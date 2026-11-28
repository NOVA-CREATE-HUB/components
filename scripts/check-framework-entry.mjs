import { createRequire } from "node:module";
import { resolve } from "node:path";

const repository = resolve(import.meta.dirname, "..");

const require = createRequire(resolve(repository, "mcp/package.json"));

const { build } = require("esbuild");

const entry = process.argv[2] ?? "./src/next-index";

const result = await build({
  stdin: {
    contents: `export {Launchpad, LaunchpadItem, Button, RouterAdapterProvider, useNextRouterAdapter} from ${JSON.stringify(entry)};`,
    resolveDir: repository,
  },
  bundle: true,
  write: false,
  outdir: resolve(repository, ".local-next-entry-proof"),
  format: "esm",
  platform: "browser",
  logLevel: "silent",
  loader: { ".css": "empty", ".woff2": "file", ".svg": "file", ".png": "file", ".jpg": "file", ".jpeg": "file", ".webp": "file", ".gif": "file", ".ttf": "dataurl" },
  plugins: [{
    name: "forbid-optional-react-router",
    setup(builder) {
      builder.onResolve({ filter: /.*/ }, ({ path }) => {
        if (path === "react-router-dom" || path.startsWith("react-router-dom/")) {
          return { errors: [{ text: "The Next entry reached the optional React Router dependency" }] };
        }

        if (/\.worker\.ts\?worker&url/.test(path)) return { path, external: true };

        if (!path.startsWith(".") && !path.startsWith("/")) return { path, external: true };
      });
    },
  }],
});

if (!result.outputFiles.some((file) => file.text.includes("Launchpad"))) throw new Error("Launchpad is absent from the Next consumer output");

console.log(JSON.stringify({ entry, launchpad: true, reactRouterImported: false }));
