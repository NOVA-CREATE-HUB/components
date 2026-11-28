import { existsSync, realpathSync } from "node:fs";
import { createRequire } from "node:module";
import path from "node:path";
import { projectServerEntry } from "./util.js";

export function hasMcpSdk(projectRoot: string): boolean {
  const entry = path.resolve(projectRoot, projectServerEntry(projectRoot));
  const requireFromServer = createRequire(existsSync(entry) ? realpathSync(entry) : entry);

  try {
    requireFromServer.resolve("@modelcontextprotocol/sdk/server/mcp.js");

    return true;
  } catch (error) {
    if (!(error instanceof Error) || !("code" in error) || error.code !== "MODULE_NOT_FOUND") throw error;

    return false;
  }
}
