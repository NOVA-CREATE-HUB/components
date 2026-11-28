import { access, mkdir, mkdtemp, readFile, rm, writeFile, symlink, unlink } from "node:fs/promises";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { runSetup, type SetupServices } from "../mcp/src/installers/setup";
import * as claude from "../mcp/src/installers/claude";
import * as cursor from "../mcp/src/installers/cursor";
import * as opencode from "../mcp/src/installers/opencode";
import { projectServerEntry } from "../mcp/src/installers/util";
import { hasMcpSdk } from "../mcp/src/installers/sdk";

const fixtures: string[] = [];

async function fixture() {
  const root = await mkdtemp(join(tmpdir(), "components-sdk-setup-"));
  fixtures.push(root);
  const entry = join(root, "node_modules/@nova-create-hub/components/dist/mcp");
  await mkdir(entry, { recursive: true });
  await writeFile(join(entry, "index.js"), "");

  return root;
}

const services: SetupServices = {
  hasSdk: hasMcpSdk,
  async installGuidance(root) {
    await mkdir(join(root, ".ai"), { recursive: true });
    await writeFile(join(root, ".ai/SKILL.md"), "Local UI guidance");
    await writeFile(join(root, ".ai/image-to-components.md"), "Updated image guidance");
  },
  async installTools(root, configureMcp) {
    return [
      await claude.install(root, join(root, ".ai/SKILL.md"), join(root, ".ai/image-to-components.md"), configureMcp),
      await cursor.install(root, join(root, ".ai/SKILL.md"), join(root, ".ai/image-to-components.md"), configureMcp),
      await opencode.install(root, configureMcp),
    ];
  },
};

afterEach(async () => {
  vi.restoreAllMocks();
  await Promise.all(fixtures.splice(0).map((root) => rm(root, { recursive: true, force: true })));
});

describe("optional SDK setup status", () => {
  it("reports the prerequisite and avoids configuring a server that cannot start", async () => {
    const root = await fixture();
    await mkdir(join(root, ".ai"));
    await writeFile(join(root, ".ai/novaui.json"), '{"version":"0.1.0"}');
    const output = vi.spyOn(console, "log").mockImplementation(() => {});
    await runSetup(root, services);
    const text = output.mock.calls.map((call) => call.join(" ")).join("\n");
    expect(text).toContain("MCP setup is incomplete");
    expect(text).toContain("upgraded: 0.1.0 ->");
    expect(text).toContain("npm install --save-dev @modelcontextprotocol/sdk");
    expect(text).not.toContain("Restart your AI tool to connect");
    await expect(access(join(root, ".mcp.json"))).rejects.toMatchObject({ code: "ENOENT" });
    expect(await readFile(join(root, ".ai/SKILL.md"), "utf8")).toBe("Local UI guidance");
    expect(await readFile(join(root, ".claude/skills/nova-ui/SKILL.md"), "utf8")).toBe("Local UI guidance");
    expect(await readFile(join(root, ".claude/skills/image-to-components/SKILL.md"), "utf8")).toBe("Updated image guidance");
    expect(await readFile(join(root, "CLAUDE.md"), "utf8")).toContain("nova-ui");
    expect(await readFile(join(root, ".cursor/rules/nova-ui.mdc"), "utf8")).toContain("Local UI guidance");
    expect(await readFile(join(root, ".cursor/rules/image-to-components.mdc"), "utf8")).toContain("Updated image guidance");
    await expect(access(join(root, ".cursor/mcp.json"))).rejects.toMatchObject({ code: "ENOENT" });
    await expect(access(join(root, "opencode.json"))).rejects.toMatchObject({ code: "ENOENT" });
  });

  it("configures tools only when the real server SDK resolves", async () => {
    const root = await fixture();
    const sdk = join(root, "node_modules/@modelcontextprotocol/sdk");
    await mkdir(sdk, { recursive: true });
    await writeFile(join(sdk, "package.json"), '{"name":"@modelcontextprotocol/sdk","exports":{"./server/mcp.js":"./mcp.js"}}');
    await writeFile(join(sdk, "mcp.js"), "export {};");
    const output = vi.spyOn(console, "log").mockImplementation(() => {});
    await runSetup(root, services);
    expect(JSON.parse(await readFile(join(root, ".mcp.json"), "utf8"))).toHaveProperty("mcpServers.nova-ui");
    expect(output.mock.calls.flat().join(" ")).toContain("Restart your AI tool to connect");
  });
});


it("refreshes skills but preserves and explains existing MCP entries without the SDK", async () => {
  const root = await fixture();
  const existing = '{ "mcpServers": { "nova-ui": { "command": "old-node" }, "other": { "command": "other" } } }';
  const openCode = '{ "mcp": { "nova-ui": { "type": "local", "command": ["old-node"], "enabled": true }, "other": { "type": "remote", "url": "https://example.test" } } }';
  await mkdir(join(root, ".claude/skills/nova-ui"), { recursive: true });
  await mkdir(join(root, ".cursor"));
  await writeFile(join(root, ".claude/skills/nova-ui/SKILL.md"), "Old skill");
  await writeFile(join(root, ".mcp.json"), existing);
  await writeFile(join(root, ".cursor/mcp.json"), existing);
  await writeFile(join(root, "opencode.json"), openCode);
  const output = vi.spyOn(console, "log").mockImplementation(() => {});
  await runSetup(root, services);
  expect(await readFile(join(root, ".claude/skills/nova-ui/SKILL.md"), "utf8")).toBe("Local UI guidance");
  expect(await readFile(join(root, ".mcp.json"), "utf8")).toBe(existing);
  expect(await readFile(join(root, ".cursor/mcp.json"), "utf8")).toBe(existing);
  expect(await readFile(join(root, "opencode.json"), "utf8")).toBe(openCode);
  expect(output.mock.calls.flat().join(" ")).toContain("Existing nova-ui MCP entries for this server are unchanged and will not start");
});


it.each(["@nova-create-hub/components"])("keeps the project link portable across %s upgrades", async library => {
  const root = await mkdtemp(join(tmpdir(), "components-linked-setup-"));
  fixtures.push(root);
  const scope = library.split("/")[0];
  const linked = join(root, "node_modules", library);
  await mkdir(join(root, "node_modules", scope), { recursive: true });
  const entry = `node_modules/${library}/dist/mcp/index.js`;
  await writeFile(join(root, "guidance"), "UI guidance");
  await writeFile(join(root, "images"), "Image guidance");

  for (const version of ["one", "two"]) {
    const target = join(root, "node_modules/.pnpm", version, "package");
    await mkdir(join(target, "dist/mcp"), { recursive: true });
    await writeFile(join(target, "dist/mcp/index.js"), version);

    if (version === "two") await unlink(linked);
    await symlink(target, linked);
    expect(projectServerEntry(root)).toBe(entry);
    expect(await readFile(join(root, entry), "utf8")).toBe(version);
    await claude.install(root, join(root, "guidance"), join(root, "images"), true);
    await cursor.install(root, join(root, "guidance"), join(root, "images"), true);
    await opencode.install(root, true);
    expect(await readFile(join(root, ".mcp.json"), "utf8")).toContain(entry);
    expect(await readFile(join(root, ".cursor/mcp.json"), "utf8")).toContain(entry);
    expect(await readFile(join(root, "opencode.json"), "utf8")).toContain(entry);
  }
});
