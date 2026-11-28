import { z } from "zod";
import { defineConfig } from "vite";
import type { Plugin } from "vite";
import react from "@vitejs/plugin-react";
import { existsSync, readFileSync, readdirSync } from "fs";
import { basename, dirname, resolve } from "path";
import { libInjectCss } from "vite-plugin-lib-inject-css";

const target = process.env.BUILD_TARGET || "default";

const isPackageImport = (id: string) =>
	id !== "pdfjs-dist/build/pdf.worker.min.mjs?url&no-inline" &&
	!id.startsWith(".") &&
	!id.startsWith("/") &&
	!id.startsWith("\0") &&
	!/^[A-Za-z]:[\\/]/.test(id);

function bulkImportWorkerUnzip(): Plugin {
	let isBulkWorker = false;
	let patched = false;
	let checkpointPatched = false;

	return {
		name: "bulk-import-worker-synchronous-unzip",
		enforce: "pre",
		options(options) {
			const entry = z.string().safeParse(options.input);

			if (!entry.success || !entry.data.replaceAll("\\", "/").endsWith("/parseSpreadsheetFile.worker.ts")) return null;

			return { ...options, preserveEntrySignatures: "strict" };
		},
		transform(code, id) {
			const path = id.split("?")[0].replaceAll("\\", "/");

			if (path.endsWith("/parseSpreadsheetFile.worker.ts")) isBulkWorker = true;

			if (isBulkWorker && path.endsWith("/read-excel-file/modules/utility/checkpoint.js")) {
				const marker = "typeof window !== 'undefined' ? Boolean(window.READ_EXCEL_FILE_CHECKPOINTS) : false";

				if (code.split(marker).length !== 2) {
					this.error("The read-excel-file checkpoint module changed. Reverify the Bulk Import worker adapter before building.");
				}

				checkpointPatched = true;

				// Next's browser compiler folds typeof window even inside emitted worker assets.
				return { code: code.replace(marker, "typeof globalThis.window !== 'undefined' ? Boolean(globalThis.window.READ_EXCEL_FILE_CHECKPOINTS) : false"), map: null };
			}

			// read-excel-file 9.3.20 renamed this module from unzipFromArrayBuffer.js; its fflate import and callback are unchanged.
			if (!isBulkWorker || !path.endsWith("/read-excel-file/modules/zip/unzipFromUint8Array.js")) return null;
			const marker = "import { unzip } from 'fflate';";

			if (code.split(marker).length !== 2) {
				this.error("The read-excel-file unzip module changed. Reverify the Bulk Import worker adapter before building.");
			}

			patched = true;

			return {
				code: code.replace(marker, `import { unzipSync } from 'fflate';
function unzip(archive, callback) {
  let files;
  try { files = unzipSync(archive); }
  catch (error) { callback(error); return; }
  callback(null, files);
}`),
				map: null,
			};
		},
		generateBundle(_options, bundle) {
			if (!isBulkWorker) return;

			if (!patched) this.error("The Bulk Import worker did not include its verified synchronous unzip adapter.");

			if (!checkpointPatched) this.error("The Bulk Import worker did not include its verified checkpoint guard.");

			if (!Object.values(bundle).some((output) => output.type === "chunk" && output.exports.includes("readSpreadsheetRows"))) {
				this.error("The Bulk Import parser asset did not retain its verified entry function.");
			}

			const notices = new Map<string, string>();

			for (const output of Object.values(bundle)) {
				if (output.type !== "chunk") continue;

				for (const [moduleId, included] of Object.entries(output.modules)) {
					if (included.renderedLength === 0 || !moduleId.includes("node_modules")) continue;
					let directory = dirname(moduleId.split("?")[0]);
					let metadataNotice: [string, string] | null = null;

					while (directory !== dirname(directory) && basename(directory) !== "node_modules") {
						const manifest = resolve(directory, "package.json");
						const license = ["LICENSE", "LICENSE.md", "LICENSE.txt", "LICENCE", "LICENCE.md", "LICENCE.txt"].find((name) => existsSync(resolve(directory, name)));

						if (existsSync(manifest) && license) {
							const info = JSON.parse(readFileSync(manifest, "utf8"));
							notices.set(directory, `${info.name} ${info.version}\n${readFileSync(resolve(directory, license), "utf8")}`);

							if (info.name === "read-excel-file") {
								const saxen = [resolve(directory, "node_modules/saxen"), resolve(directory, "../saxen")].find((path) => existsSync(resolve(path, "LICENSE")));

								if (!saxen) this.error("The Bulk Import worker is missing the license for read-excel-file's bundled Saxen parser.");
								const source = JSON.parse(readFileSync(resolve(saxen, "package.json"), "utf8"));
								notices.set(saxen, `saxen ${source.version}\n${readFileSync(resolve(saxen, "LICENSE"), "utf8")}`);
							}

							break;
						}

						if (existsSync(manifest)) {
							const info = JSON.parse(readFileSync(manifest, "utf8"));

							if (info.license) {
								metadataNotice = [directory, JSON.stringify({ name: info.name, version: info.version, license: info.license, author: info.author, repository: info.repository }, null, 2)];
							}
						}

						directory = dirname(directory);
					}

					if (basename(directory) === "node_modules" && metadataNotice) notices.set(...metadataNotice);
				}
			}

			this.emitFile({ type: "asset", fileName: "assets/bulk-import-worker.LICENSE.txt", source: Array.from(notices.values()).sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)).join("\n\n") });
		},
	};
}

const configs = {
	default: () =>
		defineConfig({
			plugins: [react(), libInjectCss()],
			worker: { format: "es", plugins: () => [bulkImportWorkerUnzip()] },
			// Relative base: a `?no-inline` asset is emitted as a file and
			// referenced as new URL("x", import.meta.url), which the consuming
			// app's bundler resolves. Without it the URL is root-absolute.
			base: "./",
			build: {
				lib: {
					entry: resolve(__dirname, "src/index.ts"),
					name: "NovaComponents",
					formats: ["es", "cjs"],
					fileName: (format: string) =>
						format === "es" ? "index.js" : "index.cjs",
				},
				rollupOptions: {
					external: isPackageImport,
					output: {
						globals: {
							react: "React",
							"react-dom": "ReactDOM",
							"react/jsx-runtime": "jsxRuntime",
						},
						assetFileNames: "[name][extname]",
					},
				},
			},
		}),

	next: () =>
		defineConfig({
			plugins: [react(), libInjectCss()],
			worker: { format: "es", plugins: () => [bulkImportWorkerUnzip()] },
			// Relative base: a `?no-inline` asset is emitted as a file and
			// referenced as new URL("x", import.meta.url), which the consuming
			// app's bundler resolves. Without it the URL is root-absolute.
			base: "./",
			build: {
				outDir: "dist",
				emptyOutDir: false,
				lib: {
					entry: resolve(__dirname, "src/next-index.ts"),
					name: "NovaComponentsNext",
					formats: ["es", "cjs"],
					fileName: (format: string) =>
						format === "es" ? "next.js" : "next.cjs",
				},
				rollupOptions: {
					external: isPackageImport,
					output: {
						globals: {
							react: "React",
							"react-dom": "ReactDOM",
							"react/jsx-runtime": "jsxRuntime",
						},
						assetFileNames: (info: { name?: string }) => {
							if (info.name === "next") {
								return "next.css";
							}

							return "[name][extname]";
						},
						manualChunks: () => "next",
					},
				},
				cssCodeSplit: false,
			},
		}),

	// The package's ESM entry (`index`) and the per-component entries
	// (`@nova-create-hub/components/<dir>`). One output file per source module, so an
	// app's bundler keeps only the modules it imports and splits them across its
	// lazy chunks. Every package external, no CSS: apps import style.css (or
	// components.css) once.
	modules: () =>
		defineConfig({
			plugins: [react()],
			worker: { format: "es", plugins: () => [bulkImportWorkerUnzip()] },
			base: "./",
			build: {
				outDir: "dist/modules",
				emptyOutDir: true,
				cssCodeSplit: false,
				lib: {
					entry: {
						index: resolve(__dirname, "src/index.ts"),
						...Object.fromEntries(
							readdirSync(resolve(__dirname, "src/components"))
								.filter((dir) =>
									existsSync(resolve(__dirname, "src/components", dir, "index.ts")),
								)
								.map((dir) => [
									`components/${dir}/index`,
									resolve(__dirname, "src/components", dir, "index.ts"),
								]),
						),
						"react-router": resolve(__dirname, "src/react-router.ts"),
						"router-adapter": resolve(__dirname, "src/router-adapter.ts"),
					},
					formats: ["es"],
				},
				rollupOptions: {
					external: isPackageImport,
					output: {
						preserveModules: true,
						preserveModulesRoot: "src",
						entryFileNames: "[name].js",
						assetFileNames: "[name][extname]",
					},
				},
			},
		}),
};

const configFn = configs[target];

if (!configFn) {
	throw new Error(
		`Unknown BUILD_TARGET: ${target}. Expected "default", "next" or "modules".`,
	);
}

export default configFn();
