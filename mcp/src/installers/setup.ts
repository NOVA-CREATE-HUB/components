import { z } from "zod";
import { hasMcpSdk } from "./sdk.js";
import { mkdir, copyFile, cp, rm, stat } from "node:fs/promises";
import path from "node:path";
import { PACKAGE_VERSION, SKILL_SOURCE_PATH, SKILL_IMAGE_SOURCE_PATH, GUIDANCE_SOURCE_DIR } from "../paths.js";
import * as claude from "./claude.js";
import * as cursor from "./cursor.js";
import * as codex from "./codex.js";
import * as opencode from "./opencode.js";
import {
  type InstallResult,
  MCP_SERVER_NAME,
  mcpServerCommand,
  readJsonIfExists,
  writeJson,
} from "./util.js";

/** Records which version a project was last set up with, so the next install
 * can tell an upgrade from a re-run. Lives next to the skills setup already
 * writes, and is rewritten on every run. */
const VERSION_STAMP = [".ai", "novaui.json"];

async function readStampedVersion(cwd: string): Promise<string | null> {
  const stamp = await readJsonIfExists(path.join(cwd, ...VERSION_STAMP));
  const version = stamp?.version;

  const parsed = z.string().safeParse(version);

  return parsed.success ? parsed.data : null;
}

/** Printed as the last thing an install says, because an upgrade is the one
 * moment the codemod is worth running and the moment nobody goes looking for
 * it. An agent that reads nothing else reads the tail of its own install log. */
function upgradeNotice(from: string, to: string): string {
  const rule = "=".repeat(70);

  return [
    "",
    rule,
    `  @nova-create-hub/components upgraded: ${from} -> ${to}`,
    "",
    "  Run the codemod before writing or editing any UI code:",
    "",
    "    npx novaui migrate           # dry run, prints every change it would make",
    "    npx novaui migrate --write   # apply",
    "",
    "  It rewrites what is mechanical and reports, with a file and line, what",
    "  needs a decision. For the breaking changes it cannot rewrite, read the",
    '  migration guide: get_component("migration-v2") over MCP, or',
    "  https://nova-components.vercel.app/docs/migration-v2",
    "",
    "  Using the MCP server? Call its `migrate` tool instead of the CLI.",
    rule,
    "",
  ].join("\n");
}

export async function installGuidance(cwd: string): Promise<void> {
  const aiDir = path.join(cwd, ".ai");
  await mkdir(aiDir, { recursive: true });
  await copyFile(path.join(GUIDANCE_SOURCE_DIR, "SKILL.md"), path.join(aiDir, "SKILL.md"));
  await copyFile(SKILL_IMAGE_SOURCE_PATH, path.join(aiDir, "image-to-components.md"));
  await cp(GUIDANCE_SOURCE_DIR, path.join(aiDir, "nova-guidance"), { recursive: true });
}

/** Held while one setup writes into a project. pnpm runs a postinstall per
 * installed copy, and a workspace whose packages bring different peer sets holds
 * several copies, so several setups start at once against the same project root.
 * Unlocked, one run deletes a guidance file the other is copying (`chmod`
 * ENOENT) and reads a config the other has just truncated. */
const SETUP_LOCK = [".ai", ".novaui-setup.lock"];

/** A lock older than this was left by a setup that died, never by one still running. */
const STALE_LOCK_MS = 120_000;

/** The errno code Node puts on a failed filesystem call. */
const fsErrorSchema = z.object({ code: z.string() });

async function createLock(lockDir: string): Promise<boolean> {
  try {
    await mkdir(lockDir);

    return true;
  } catch (error) {
    if (fsErrorSchema.safeParse(error).data?.code === "EEXIST") return false;

    throw error;
  }
}

async function lockAge(lockDir: string): Promise<number> {
  try {
    return Date.now() - (await stat(lockDir)).mtimeMs;
  } catch (error) {
    // Released between our attempt and this look: it is not stale, it is gone.
    if (fsErrorSchema.safeParse(error).data?.code === "ENOENT") return 0;

    throw error;
  }
}

/** Takes the project's setup lock, replacing a stale one. Null means another
 * setup holds it; that run writes the same files, so this one has nothing to do. */
async function acquireSetupLock(cwd: string): Promise<(() => Promise<void>) | null> {
  const lockDir = path.join(cwd, ...SETUP_LOCK);
  await mkdir(path.dirname(lockDir), { recursive: true });

  let acquired = await createLock(lockDir);

  if (!acquired && (await lockAge(lockDir)) > STALE_LOCK_MS) {
    await rm(lockDir, { recursive: true, force: true });
    acquired = await createLock(lockDir);
  }

  return acquired ? () => rm(lockDir, { recursive: true, force: true }) : null;
}

async function installDetectedTools(cwd: string, configureMcp: boolean): Promise<InstallResult[]> {
  const results: InstallResult[] = [];

  if (claude.detect(cwd))
    results.push(await claude.install(cwd, SKILL_SOURCE_PATH, SKILL_IMAGE_SOURCE_PATH, configureMcp));

  if (cursor.detect(cwd))
    results.push(await cursor.install(cwd, SKILL_SOURCE_PATH, SKILL_IMAGE_SOURCE_PATH, configureMcp));

  if (configureMcp && codex.detect()) results.push(await codex.install());

  if (opencode.detect(cwd)) results.push(await opencode.install(cwd, configureMcp));

  return results;
}

export interface SetupServices {
  hasSdk: (cwd: string) => boolean;
  installGuidance: (cwd: string) => Promise<void>;
  installTools: (cwd: string, configureMcp: boolean) => Promise<InstallResult[]>;
}

const DEFAULT_SETUP_SERVICES: SetupServices = {
  hasSdk: hasMcpSdk,
  installGuidance,
  installTools: installDetectedTools,
};

export async function runSetup(cwd: string = process.cwd(), services: SetupServices = DEFAULT_SETUP_SERVICES): Promise<void> {
  const release = await acquireSetupLock(cwd);

  if (!release) {
    console.log("novaui setup: another setup is already running in this project, so this one was skipped.");

    return;
  }

  try {
    await setupProject(cwd, services);
  } finally {
    await release();
  }
}

async function setupProject(cwd: string, services: SetupServices): Promise<void> {
  console.log("novaui setup — detecting AI tools...\n");

  // Read before anything is written: the stamp is what the previous install
  // left behind, and it is about to be overwritten with the current version.
  const previousVersion = await readStampedVersion(cwd);

  // Always drop the cross-tool skills, regardless of which specific tool (if any) is detected.
  await services.installGuidance(cwd);
  console.log(".ai/nova-guidance contains UI standards, tree shaking and all six anti-slop skills. Read them alongside the repository's own rules.");
  console.log("✓ .ai/SKILL.md, .ai/image-to-components.md written\n");

  const sdkAvailable = services.hasSdk(cwd);
  const results = await services.installTools(cwd, sdkAvailable);

  await writeJson(path.join(cwd, ...VERSION_STAMP), { version: PACKAGE_VERSION });

  if (!sdkAvailable) {
    for (const result of results) console.log(`${result.changed ? "Updated" : "Current"} ${result.name}: ${result.detail}`);
    console.log(
      "MCP setup is incomplete: install the optional SDK (npm install --save-dev @modelcontextprotocol/sdk), then rerun novaui setup. " +
      "Tool-specific skills and rules were installed. Existing nova-ui MCP entries for this server are unchanged and will not start until the SDK is installed. " +
      "No new MCP server configuration was written; UI components do not require the SDK."
    );
  } else if (results.length === 0) {
    // Deliberately not `npx components-mcp`: that name is an unrelated package
    // on the registry, which npx reaches for when the local bin is missing.
    console.log(
      "No supported AI tool detected (looked for .claude/, .mcp.json, .cursor/, ~/.codex/, " +
        "opencode.json, ~/.config/opencode).\n" +
        "\nTo wire the nova-ui MCP server by hand, add this to the project's .mcp.json:\n" +
        `\n${JSON.stringify({ mcpServers: { [MCP_SERVER_NAME]: mcpServerCommand(cwd) } }, null, 2)}\n` +
        "\nThen re-run `npx novaui setup` to drop the skills alongside it."
    );
  } else {
    for (const r of results) {
      console.log(`${r.changed ? "✓" : "•"} ${r.name}: ${r.detail}`);
    }

    // A written config is not a running server: hosts read it at startup, and
    // Claude Code asks the user to approve a project-scoped one first.
    console.log(
      `\nRestart your AI tool to connect the ${MCP_SERVER_NAME} MCP server ` +
        "(Claude Code will ask the user to approve it once)."
    );
  }

  // A first install has nothing to migrate; only a version that moved does.
  if (previousVersion && previousVersion !== PACKAGE_VERSION) {
    console.log(upgradeNotice(previousVersion, PACKAGE_VERSION));
  }
}
