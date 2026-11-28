#!/usr/bin/env node
let sdkAvailable = false;

try {
  import.meta.resolve("@modelcontextprotocol/sdk/server/mcp.js");
  sdkAvailable = true;
} catch (error) {
  if (!(error instanceof Error) || !("code" in error) || error.code !== "ERR_MODULE_NOT_FOUND") throw error;
  console.error("The optional MCP server needs @modelcontextprotocol/sdk. Install it in the project running components-mcp or novaui mcp, then try again. UI components do not require it.");
  process.exitCode = 1;
}

if (sdkAvailable) await import("./server.js");
