#!/usr/bin/env node
// Proves an app that imports one component does not get the whole library.
// Builds three throwaway fixtures the way a consuming app would (Vite app build,
// minified, packages external) that import Button:
//   A  from the package's ESM entry (dist/modules/index.js, one file per module)
//   B  from its per-component entry (dist/modules/components/button)
//   C  from the single-file bundle (dist/index.js), kept for direct imports
// Each fails on a marker found in its JS or on going over its byte budget.
// A and B must carry nothing but Button and the router adapter the entry
// registers; C keeps the asset URL references a single file cannot drop, so it
// is held to a budget and to "no base64, no static heavy imports". Run after
// `pnpm build`.
import { Buffer } from "node:buffer";
import { mkdtempSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "vite";

const ROOT = resolve(fileURLToPath(new URL("..", import.meta.url)));

// Base64 payloads and static imports of the on-demand packages.
const HEAVY_MARKERS = [
	";base64,",
	'from "papaparse"',
	'from "read-excel-file',
	'from "write-excel-file',
	'from "lottie-web"',
	'from "pdfjs-dist"',
];

// Class names of components that must drop out of a Button-only import. A
// component that is not tree-shaken drags its class string into the bundle,
// so the list names the newer components that are easiest to leave pinned by
// a top-level side effect.
const NEW_COMPONENT_MARKERS = [
	"nova-page-banner",
	"nova-list-item",
	"nova-stage-stepper",
	"nova-dots-loader",
	"nova-metric-cards",
	"nova-expandable-item",
	"nova-popup",
	"nova-confirm-popup",
	"nova-card",
	"nova-record-preview",
	"nova-record-cell",
	"nova-table-detail-cell",
	"nova-processing-widget",
	"nova-document-viewer__pdf",
];

// Anything from another component: B imports Button and nothing else.
const FOREIGN_MARKERS = [
	"hero-1",
	"nova futuristic artwork",
	"adinkra-symbol",
	"nova-sidebar",
	"nova-table",
	"nova-hero-banner",
];

const FIXTURES = [
	{
		name: "A",
		target: join(ROOT, "dist/modules/index.js"),
		markers: [...HEAVY_MARKERS, ...FOREIGN_MARKERS, ...NEW_COMPONENT_MARKERS],
		budget: 8_000,
	},
	{
		name: "B",
		target: join(ROOT, "dist/modules/components/button/index.js"),
		markers: [...HEAVY_MARKERS, ...FOREIGN_MARKERS, ...NEW_COMPONENT_MARKERS],
		budget: 5_000,
	},
	{
		name: "C",
		target: join(ROOT, "dist/index.js"),
		markers: [...HEAVY_MARKERS, ...NEW_COMPONENT_MARKERS],
		budget: 250_000,
	},
];

const isExternal = (id) =>
	!id.startsWith(".") &&
	!id.startsWith("/") &&
	!id.startsWith("\0") &&
	!/^[A-Za-z]:[\\/]/.test(id);

const workDir = mkdtempSync(join(tmpdir(), "treeshake-"));

let failed = false;

try {
	for (const { name, target, markers, budget } of FIXTURES) {
		const entry = join(workDir, `${name}.js`);
		writeFileSync(entry, `import { Button } from ${JSON.stringify(target)};\nconsole.log(Button);\n`);

		const result = await build({
			configFile: false,
			logLevel: "silent",
			root: workDir,
			build: {
				write: false,
				minify: true,
				// The app's own small-asset inlining is its choice; measure only
				// what the library ships.
				assetsInlineLimit: 0,
				rollupOptions: { input: entry, external: isExternal },
			},
		});

		const outputs = (Array.isArray(result) ? result : [result]).flatMap((r) => r.output);

		const code = outputs
			.filter((chunk) => chunk.type === "chunk")
			.map((chunk) => chunk.code)
			.join("\n");

		const found = markers.filter((marker) => code.includes(marker));
		const bytes = Buffer.byteLength(code);
		const problems = [...found];

		if (bytes > budget) problems.push(`over budget ${budget}`);

		if (problems.length > 0) {
			failed = true;
			console.log(`${name} ${bytes} bytes FAIL: ${problems.join(", ")}`);
		} else {
			console.log(`${name} ${bytes} bytes ok (budget ${budget})`);
		}
	}
} finally {
	rmSync(workDir, { recursive: true, force: true });
}

process.exit(failed ? 1 : 0);
