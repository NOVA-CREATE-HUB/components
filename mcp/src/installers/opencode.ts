import { jsonObjectSchema, type JsonObject } from "../json.js";
import { existsSync } from "node:fs";
import os from "node:os";
import path from "node:path";
import {
  type InstallResult,
  appendPointerOnce,
  mcpServerCommand,
  readJsonIfExists,
  writeJson,
} from "./util.js";

export function detect(cwd: string): boolean {
  return (
    existsSync(path.join(cwd, "opencode.json")) ||
    existsSync(path.join(os.homedir(), ".config", "opencode"))
  );
}

// Verified against https://opencode.ai/docs/mcp-servers/ and
// https://opencode.ai/docs/config/: top-level `mcp` key in a project-root
// `opencode.json`, each entry `{ type: "local", command: [...], enabled }`.
export async function install(cwd: string, configureMcp = true): Promise<InstallResult> {
  let mcpChanged = false;

  if (configureMcp) {
    const configPath = path.join(cwd, "opencode.json");
    const existing = await readJsonIfExists(configPath);
    const isNewFile = !existing;
    const data: JsonObject = { ...existing };

    if (isNewFile) data.$schema ??= "https://opencode.ai/config.json";
    const parsedMcp = jsonObjectSchema.safeParse(data.mcp);
    const mcp = parsedMcp.success ? { ...parsedMcp.data } : {};
    const command = mcpServerCommand(cwd);

    const desired = {
      type: "local",
      command: [command.command, ...command.args],
      enabled: true,

  };

  const already = JSON.stringify(mcp["nova-ui"]) === JSON.stringify(desired);
  mcp["nova-ui"] = desired;
  data.mcp = mcp;
  await writeJson(configPath, data);
  mcpChanged = !already;

  }

  const agentsChanged = await appendPointerOnce(
    path.join(cwd, "AGENTS.md"),
    "nova-ui",
    "<!-- nova-ui -->\nUse the `nova-ui` MCP server (`search_components`, `get_component`, " +
      "`get_rules`) before building UI with `@nova-create-hub/components`. Given a screenshot, image, " +
      "mockup, or description of a screen to build, decompose it and map every element to an " +
      "existing `@nova-create-hub/components` component/variant via the MCP before writing markup , " +
      "only build custom UI if the user explicitly asks for it.\n",
    "Agent notes"
  );

  const changed = mcpChanged || agentsChanged;

  return {
    name: "OpenCode",
    changed,
    detail: (configureMcp ? `opencode.json${mcpChanged ? " (updated)" : " (already set)"}, ` : "MCP configuration unchanged (optional SDK missing), ") + `AGENTS.md${agentsChanged ? " (updated)" : " (already set)"}`,
  };
}
