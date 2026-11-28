#!/usr/bin/env node
// Keep the full stylesheet and emit opt-in font-free and isolated stylesheets.
import { copyFileSync, readFileSync, writeFileSync, existsSync } from "node:fs";
import { resolve } from "node:path";
import { fileURLToPath } from "node:url";
import postcss from "postcss";

const DIST = resolve(fileURLToPath(new URL("..", import.meta.url)), "dist");

const source = resolve(DIST, "index.css");

if (!existsSync(source)) {
	throw new Error(`split-css: ${source} is missing. Run the vite build first.`);
}

const root = postcss.parse(readFileSync(source, "utf8"), { from: source });

const fonts = postcss.root();

const components = root.clone();

root.walkAtRules("font-face", (rule) => {
	fonts.append(rule.clone());
});

components.walkAtRules("font-face", (rule) => {
	rule.remove();
});

const fontCount = fonts.nodes.length;

if (fontCount === 0) {
	throw new Error("split-css: dist/index.css holds no @font-face rules.");
}

writeFileSync(resolve(DIST, "fonts.css"), fonts.toString());

writeFileSync(resolve(DIST, "components.css"), components.toString());

const isolated = components.clone();

isolated.walkAtRules("theme", (rule) => rule.remove());

isolated.walkComments((comment) => comment.remove());

const componentScope = ':where([class*="nova-"], [class*="nova-"], .nova-theme *, .nova-theme *)';

isolated.walkRules((rule) => {
	if (rule.parent?.type === "atrule" && rule.parent.name.endsWith("keyframes")) return;
	const scopedSelectors = [];
	const defaultSelectors = [];

	for (const selector of rule.selectors) {
		if (selector.includes(".nova-") || selector.includes(".nova-") || selector.startsWith("[data-nova-") || selector.startsWith("[data-nova-")) {
			scopedSelectors.push(selector);
		} else if (selector.startsWith("html[data-nova-") && rule.nodes.some((node) => node.type === "decl" && !node.prop.startsWith("--"))) {
			const pseudo = ["::before", "::after"].find((suffix) => selector.endsWith(suffix)) ?? "";
			const target = pseudo ? selector.slice(0, -pseudo.length) : selector;

			scopedSelectors.push(`${target}${componentScope}${pseudo}`);
		} else if (rule.nodes.some((node) => node.type === "decl" && (node.prop.startsWith("--nova-") || node.prop.startsWith("--nova-")))) {
			defaultSelectors.push(selector);
		}
	}

	if (defaultSelectors.length) {
		const defaults = rule.clone({ selectors: defaultSelectors });

		defaults.walkDecls((declaration) => {
			if (!declaration.prop.startsWith("--nova-") && !declaration.prop.startsWith("--nova-")) declaration.remove();
		});
		rule.before(defaults);
	}

	if (scopedSelectors.length) rule.selectors = scopedSelectors;
	else rule.remove();
});

const boxSizing = postcss.rule({ selector: `${componentScope}, ${componentScope}::before, ${componentScope}::after` });

boxSizing.append({ prop: "box-sizing", value: "border-box" });

isolated.prepend(boxSizing);

const layered = postcss.root();

const layer = postcss.atRule({ name: "layer", params: "components.nova" });

layer.append(isolated.nodes);

layered.append(layer);

writeFileSync(resolve(DIST, "components-only.css"), layered.toString());

// Shipped as written: the opt-in that scales an app's Tailwind type steps with the text size setting.
copyFileSync(resolve(DIST, "..", "src/styles/tailwind-text-scale.css"), resolve(DIST, "tailwind-text-scale.css"));

console.log(`split-css: ${fontCount} font faces; components.css and layered components-only.css emitted`);
