/**
 * Z-index ladder gate for the blur lock.
 *
 * A lock hides the page, toasts and menus included, so its overlay and content
 * must sit above every floating layer the library ships. This reads the real
 * base.css and modal.css, so a token moved out of order fails here and not in
 * a screen where a menu opens behind the lock.
 */
import { readFileSync } from "node:fs";
import path from "node:path";
import { describe, expect, it } from "vitest";

const themeCss = readFileSync(
	path.resolve(__dirname, "../styles/theme/base.css"),
	"utf8",
);

const modalCss = readFileSync(
	path.resolve(__dirname, "../components/modal/styles/modal.css"),
	"utf8",
);

function zTokens(css: string) {
	return Object.fromEntries(
		[...css.matchAll(/(--nova-z-[\w-]+)\s*:\s*(\d+)\s*;/g)].map(
			(m) => [m[1], Number(m[2])] as const,
		),
	);
}

/** The declarations of one rule in modal.css, by its exact selector. */
function ruleBody(css: string, selector: string): string {
	const escaped = selector.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

	return new RegExp(`${escaped}\\s*\\{([^}]*)\\}`).exec(css)?.[1] ?? "";
}

/** The raise while a lock is open, from the :has() rule. */
const lockOverride = zTokens(ruleBody(modalCss, ":root:has(.nova-modal--lock)"));

/** The same raise from the attribute rule, for browsers without :has(). */
const lockAttributeOverride = zTokens(ruleBody(modalCss, ":root[data-nova-lock]"));

const z = zTokens(themeCss);

/** Floating layers a lock must sit above. */
const COVERED_LAYERS = [
	"--nova-z-popover",
	"--nova-z-select",
	"--nova-z-dropdown",
	"--nova-z-alert-content",
] as const;

describe("lock ladder in base.css", () => {
	it("defines every token the ladder reads", () => {
		for (const token of [
			"--nova-z-toast",
			"--nova-z-lock",
			"--nova-z-lock-content",
			...COVERED_LAYERS,
		]) {
			expect(z[token], `${token} missing from base.css`).toBeTypeOf("number");
		}
	});

	it("stacks lock content over the lock and the lock over toasts", () => {
		expect(z["--nova-z-lock-content"]).toBeGreaterThan(z["--nova-z-lock"]);
		expect(z["--nova-z-lock"]).toBeGreaterThan(z["--nova-z-toast"]);
	});

	it.each(COVERED_LAYERS)("keeps the lock above %s", (token) => {
		expect(z["--nova-z-lock"]).toBeGreaterThan(z[token]);
	});
});

describe("lock override in modal.css", () => {
	it("raises exactly the layers a lock covers", () => {
		expect(Object.keys(lockOverride).sort()).toEqual([
			"--nova-z-alert",
			"--nova-z-alert-content",
			"--nova-z-dropdown",
			"--nova-z-modal",
			"--nova-z-overlay",
			"--nova-z-popover",
			"--nova-z-select",
		]);
	});

	it.each(Object.entries(lockOverride))(
		"lifts %s above the lock content",
		(_token, value) => {
			expect(value).toBeGreaterThan(z["--nova-z-lock-content"]);
		},
	);

	it.each([
		"--nova-z-overlay",
		"--nova-z-modal",
		"--nova-z-alert",
		"--nova-z-alert-content",
	])("puts %s above the lock content under the lock override", (token) => {
		expect(lockOverride[token]).toBeGreaterThan(z["--nova-z-lock-content"]);
	});

	it("keeps the attribute rule identical to the :has() rule", () => {
		expect(lockAttributeOverride).toEqual(lockOverride);
	});
});
