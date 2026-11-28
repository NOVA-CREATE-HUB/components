import { spawnSync } from "node:child_process";
import { existsSync, readFileSync, rmSync, writeFileSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { z } from "zod";
import { formatUiStandards } from "./ui-standards.js";

const thisFileUrl = import.meta.url;

const __dirname = path.dirname(fileURLToPath(thisFileUrl));

// Same dev/dist split as paths.ts: from source, the bundle is read out of the
// repo's own dist/ (run `pnpm build:mcp` first); from a build or an install it
// sits beside dist/mcp/.
const ANTISLOP_DIR = thisFileUrl.endsWith(".ts")
  ? path.resolve(__dirname, "..", "..", "dist", "antislop")
  : path.resolve(__dirname, "..", "antislop");

const PLUGIN_PATH = path.join(ANTISLOP_DIR, "plugin.mjs");

/** The NOVA CREATE HUB Kit app standards, bundled from tools/repo-rules by prepare-dist.mjs. */
const STANDARDS_PATH = path.join(path.dirname(ANTISLOP_DIR), "repo-rules", "index.mjs");

const CONFIG_PATH = path.join(ANTISLOP_DIR, "config.json");

/** Never linted: dependencies, build output and agent scratch directories. */
const ALWAYS_IGNORED = [
  "**/node_modules/**",
  "**/dist/**",
  "**/build/**",
  "**/coverage/**",
  "**/.next/**",
  "**/storybook-static/**",
  "**/playwright-report/**",
  "**/test-results/**",
];

const antislopConfigSchema = z.object({
  oxlintVersion: z.string(),
  rules: z.record(z.string(), z.string()),
  ignorePatterns: z.array(z.string()),
});

export interface CheckOptions {
  roots: string[];
  antislop: boolean;
  repoRules: boolean;
  /** One standard by id, as `--rule <id>`. */
  rule: string | null;
}

type StepOutcome = "passed" | "failed" | "skipped";

interface RootResult {
  root: string;
  antislop: StepOutcome;
  repoRules: StepOutcome;
  notes: string[];
}

function loadAntislopConfig() {
  if (!existsSync(PLUGIN_PATH) || !existsSync(CONFIG_PATH)) {
    throw new Error(
      `The anti-slop bundle is missing from ${ANTISLOP_DIR}. Rebuild @nova-create-hub/components (pnpm build:mcp).`,
    );
  }

  return antislopConfigSchema.parse(JSON.parse(readFileSync(CONFIG_PATH, "utf8")));
}

/** Writes an Oxlint config that loads the bundled plugin by absolute path, so it works from any repo. */
function writeOxlintConfig(config: z.infer<typeof antislopConfigSchema>): string {
  const file = path.join(os.tmpdir(), `novaui-check-${process.pid}.oxlintrc.json`);

  const oxlintrc = {
    jsPlugins: [{ name: "anti-slop", specifier: PLUGIN_PATH }],
    rules: config.rules,
  };

  writeFileSync(file, JSON.stringify(oxlintrc, null, 2));

  return file;
}

function runAntislop(
  root: string,
  configFile: string,
  config: z.infer<typeof antislopConfigSchema>,
): StepOutcome {
  // Ignore patterns in a config resolve against the config's own directory,
  // the temp dir here, so they go on the command line to resolve from the repo.
  const ignores = [...config.ignorePatterns, ...ALWAYS_IGNORED].flatMap((pattern) => [
    "--ignore-pattern",
    pattern,
  ]);

  const result = spawnSync(
    "npx",
    [
      "--yes",
      "--loglevel=error",
      `oxlint@${config.oxlintVersion}`,
      "-c",
      configFile,
      ...ignores,
      ".",
    ],
    { cwd: root, stdio: "inherit", shell: process.platform === "win32" },
  );

  return result.status === 0 ? "passed" : "failed";
}

function runRepoRules(root: string, harness: string, rule: string | null): StepOutcome {
  const result = spawnSync(process.execPath, [harness, ...(rule ? ["--rule", rule] : [])], {
    cwd: root,
    stdio: "inherit",
  });

  return result.status === 0 ? "passed" : "failed";
}

/** The bundled standards first, then the repo's own harness when it keeps one locally. */
function runStandards(root: string, rule: string | null, notes: string[]): StepOutcome {
  if (!existsSync(STANDARDS_PATH)) {
    throw new Error(
      `The NOVA CREATE HUB Kit standards bundle is missing from ${STANDARDS_PATH}. Rebuild @nova-create-hub/components (pnpm build:mcp).`,
    );
  }

  console.log(`\n── NOVA CREATE HUB Kit standards · ${root}`);
  const standards = runRepoRules(root, STANDARDS_PATH, rule);
  const local = path.join(root, "tools", "repo-rules", "index.mjs");

  if (!existsSync(local) || rule) return standards;

  console.log(`\n── local repo rules · ${root}`);
  notes.push("also ran the local tools/repo-rules harness");

  return runRepoRules(root, local, null) === "failed" ? "failed" : standards;
}

function checkRoot(
  root: string,
  options: CheckOptions,
  antislop: { configFile: string; config: z.infer<typeof antislopConfigSchema> } | null,
): RootResult {
  const result: RootResult = { root, antislop: "skipped", repoRules: "skipped", notes: [] };

  if (!existsSync(path.join(root, "package.json"))) {
    result.notes.push("no package.json, not a JS or TS project");

    return result;
  }

  if (options.antislop && antislop) {
    console.log(`\n── anti-slop · ${root}`);
    result.antislop = runAntislop(root, antislop.configFile, antislop.config);
  }

  if (options.repoRules) result.repoRules = runStandards(root, options.rule, result.notes);

  return result;
}

/**
 * Runs the org standard against one or more repos: the anti-slop Oxlint rules
 * this package ships, then the NOVA CREATE HUB Kit app standards bundled with it, then a
 * repo's own local `tools/repo-rules` harness when it keeps one. Returns false
 * when anything failed, so callers can gate on it.
 */
export function runCheck(options: CheckOptions): boolean {
  console.log(`UI standards to read and review\n\n${formatUiStandards()}`);
  console.log("\nRead the target repository's AGENTS.md/CLAUDE.md and applicable local rules. These prose standards require human review; lint does not certify them.");
  const config = options.antislop ? loadAntislopConfig() : null;
  const configFile = config ? writeOxlintConfig(config) : null;

  const antislop =
    config && configFile ? { configFile, config } : null;

  try {
    const results = options.roots.map((root) => checkRoot(path.resolve(root), options, antislop));

    console.log("\nnovaui check");

    for (const result of results) {
      const notes = result.notes.length > 0 ? `  (${result.notes.join("; ")})` : "";
      console.log(
        `  ${result.root}\n    anti-slop: ${result.antislop}  NOVA CREATE HUB Kit standards: ${result.repoRules}${notes}`,
      );
    }

    const failed = results.filter(
      (result) => result.antislop === "failed" || result.repoRules === "failed",
    );

    console.log(
      failed.length === 0
        ? "\nAutomated checks passed. Review the printed UI standards and shipped anti-slop guidance before handover."
        : `\n${failed.length} of ${results.length} repo(s) do not follow the standard.`,
    );

    return failed.length === 0;
  } finally {
    if (configFile) rmSync(configFile, { force: true });
  }
}

/** `novaui check [dir...] [--antislop-only] [--rules-only] [--rule <id>]`. No dirs means the working directory. */
export function parseCheckArgs(rest: string[]): CheckOptions {
  const ruleIndex = rest.indexOf("--rule");
  const rule = ruleIndex === -1 ? null : (rest[ruleIndex + 1] ?? null);

  const roots = rest.filter(
    (arg, index) => !arg.startsWith("--") && (ruleIndex === -1 || index !== ruleIndex + 1),
  );

  return {
    roots: roots.length > 0 ? roots : [process.cwd()],
    antislop: !rest.includes("--rules-only") && rule === null,
    repoRules: !rest.includes("--antislop-only"),
    rule,
  };
}
