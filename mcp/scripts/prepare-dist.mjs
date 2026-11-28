#!/usr/bin/env node
// Runs after `tsc -p mcp/tsconfig.json` (as part of the root package's
// `npm run build`, or standalone via `mcp`'s own `npm run build`). Bundles
// the two things a published install needs that don't come from compiling
// src/**: the hand-authored skill doc, and a fresh generated docs index
// built from the live repo source (since neither travels with the published
// npm tarball otherwise , see mcp/src/paths.ts for the dev/published split).
//
// The MCP/CLI compile into <repo>/dist/mcp , the same `dist/` the root
// @nova-create-hub/components package already publishes , so the MCP server and CLI
// ship as part of that one package instead of a separate one.
import { build } from "esbuild";
import { cp, mkdir, readFile, readdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));

const mcpRoot = path.resolve(__dirname, ".."); // mcp/

const repoRoot = path.resolve(mcpRoot, ".."); // repo root

const distMcpDir = path.join(repoRoot, "dist", "mcp");

await mkdir(path.join(distMcpDir, "skill"), { recursive: true });

await cp(path.join(mcpRoot, "skill"), path.join(distMcpDir, "skill"), { recursive: true });

async function copyGuidance(source, destination) {
  await mkdir(destination, { recursive: true });

  for (const entry of await readdir(source, { withFileTypes: true })) {
    const targetName = entry.name.endsWith(".txt")
      ? `${entry.name.slice(0, -4)}.md`
      : entry.name;

    const target = path.join(destination, targetName);

    if (entry.isDirectory()) {
      await copyGuidance(path.join(source, entry.name), target);
    } else {
      await cp(path.join(source, entry.name), target);
    }
  }
}

await copyGuidance(path.join(mcpRoot, "guidance"), path.join(distMcpDir, "skill"));

const { formatUiStandards } = await import(path.join(distMcpDir, "ui-standards.js"));

await writeFile(path.join(distMcpDir, "skill", "design-standards.md"), `# UI design standards\n\n${formatUiStandards()}\n`);

await cp(path.join(distMcpDir, "skill", "antislop", "SKILL.md"), path.join(distMcpDir, "skill", "antislop.md"));

// The anti-slop Oxlint plugin, bundled to one ESM file (its @oxlint/plugins
// helpers inlined) with the rule set this repo enforces, so `novaui check` can
// run the same standard against any repo without installing anything there.
const antislopDir = path.join(repoRoot, "dist", "antislop");

await mkdir(antislopDir, { recursive: true });

await build({
  entryPoints: [path.join(repoRoot, "tools", "oxlint", "anti-slop", "index.ts")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: path.join(antislopDir, "plugin.mjs"),
  logLevel: "warning",
});

const oxlintrc = JSON.parse(await readFile(path.join(repoRoot, ".oxlintrc.json"), "utf8"));

const rootPackage = JSON.parse(await readFile(path.join(repoRoot, "package.json"), "utf8"));

await writeFile(
  path.join(antislopDir, "config.json"),
  `${JSON.stringify(
    {
      oxlintVersion: rootPackage.devDependencies.oxlint,
      rules: oxlintrc.rules,
      ignorePatterns: oxlintrc.ignorePatterns,
    },
    null,
    2,
  )}\n`,
);

// The NOVA CREATE HUB Kit standards an app on @nova-create-hub/components follows, bundled from
// tools/repo-rules to one file so `novaui check` runs them in any app. Only the
// ids in app-standards.mjs register; typescript is loaded from the app.
const harnessDir = path.join(repoRoot, "tools", "repo-rules");

const { ALL_RULES } = await import(path.join(harnessDir, "index.mjs"));

const { APP_STANDARDS } = await import(path.join(harnessDir, "app-standards.mjs"));

const knownRuleIds = new Set(ALL_RULES.map((rule) => rule.id));

const unknownStandards = APP_STANDARDS.filter((id) => !knownRuleIds.has(id));

if (unknownStandards.length > 0) {
  throw new Error(`app-standards.mjs names rules the harness does not register: ${unknownStandards.join(", ")}`);
}

const appStandards = new Set(APP_STANDARDS);

const notShipped = [...knownRuleIds].flatMap((id) =>
  appStandards.has(id) ? [] : [[id, "Needs NOVA CREATE HUB Kit or one app's architecture; not part of the library standards."]],
);

const appRulesPlugin = {
  name: "app-rules",
  setup(pluginBuild) {
    pluginBuild.onResolve({ filter: /local-exclusions\.mjs$/ }, () => ({ path: "exclusions", namespace: "app-rules" }));
    pluginBuild.onResolve({ filter: /^typescript$/ }, () => ({ path: "typescript", namespace: "app-rules" }));
    pluginBuild.onLoad({ filter: /^exclusions$/, namespace: "app-rules" }, () => ({
      contents: `export const NOT_REGISTERED_HERE = new Map(${JSON.stringify(notShipped)});`,
      loader: "js",
    }));
    pluginBuild.onLoad({ filter: /^typescript$/, namespace: "app-rules" }, () => ({
      contents: [
        'import { createRequire } from "node:module";',
        'import path from "node:path";',
        'const ts = createRequire(path.join(process.cwd(), "package.json"))("typescript");',
        "export default ts;",
      ].join("\n"),
      loader: "js",
    }));
  },
};

await build({
  entryPoints: [path.join(harnessDir, "index.mjs")],
  bundle: true,
  platform: "node",
  format: "esm",
  outfile: path.join(repoRoot, "dist", "repo-rules", "index.mjs"),
  plugins: [appRulesPlugin],
  logLevel: "warning",
});

console.log(`[prepare-dist] bundled ${APP_STANDARDS.length} NOVA CREATE HUB Kit app standards into dist/repo-rules/`);

const { buildIndex } = await import(path.join(distMcpDir, "indexer.js"));

const result = await buildIndex(path.join(distMcpDir, "generated"));

console.log(`[prepare-dist] bundled skill/ and generated/ into dist/mcp/ (${JSON.stringify(result)})`);
