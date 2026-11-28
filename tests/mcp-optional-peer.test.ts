import { mkdtemp, mkdir, readFile, rm, writeFile } from "node:fs/promises";
import { spawnSync } from "node:child_process";
import { tmpdir } from "node:os";
import { join, resolve } from "node:path";
import ts from "typescript";
import { describe, expect, it } from "vitest";

const repository = resolve(import.meta.dirname, "..");

async function runLauncher(withSdk: boolean) {
  const root = await mkdtemp(join(tmpdir(), "components-mcp-launcher-"));

  try {
    await writeFile(join(root, "package.json"), '{"type":"module"}');
    const source = await readFile(join(repository, "mcp/src/index.ts"), "utf8");
    const compiled = ts.transpileModule(source, { compilerOptions: { module: ts.ModuleKind.ESNext, target: ts.ScriptTarget.ES2022 } });
    await writeFile(join(root, "index.js"), compiled.outputText);
    await writeFile(join(root, "server.js"), 'console.log("server started");');

    if (withSdk) {
      const sdk = join(root, "node_modules/@modelcontextprotocol/sdk");
      await mkdir(sdk, { recursive: true });
      await writeFile(join(sdk, "package.json"), '{"name":"@modelcontextprotocol/sdk","exports":{"./server/mcp.js":"./mcp.js"}}');
      await writeFile(join(sdk, "mcp.js"), "export {};");
    }

    return spawnSync(process.execPath, [join(root, "index.js")], { encoding: "utf8", timeout: 5000 });
  } finally {
    await rm(root, { recursive: true, force: true });
  }
}

describe("optional MCP tooling", () => {
  it("does not make the server SDK a UI runtime dependency", async () => {
    const manifest = JSON.parse(await readFile(join(repository, "package.json"), "utf8"));
    expect(manifest.dependencies).not.toHaveProperty("@modelcontextprotocol/sdk");
    expect(manifest.peerDependenciesMeta["@modelcontextprotocol/sdk"].optional).toBe(true);
  });

  it("explains the opt-in dependency without a Node stack when it is absent", async () => {
    const result = await runLauncher(false);
    expect(result.status).toBe(1);
    expect(result.stderr).toContain("optional MCP server needs @modelcontextprotocol/sdk");
    expect(result.stderr).not.toContain("ERR_MODULE_NOT_FOUND");
    expect(result.stdout).not.toContain("server started");
  });

  it("starts the server when the opt-in dependency resolves", async () => {
    const result = await runLauncher(true);
    expect(result.status).toBe(0);
    expect(result.stdout).toContain("server started");
    expect(result.stderr).toBe("");
  });
});
