import { mkdtemp, mkdir, readFile, rm, symlink, writeFile } from "node:fs/promises";
import { tmpdir } from "node:os";
import { resolve, join } from "node:path";
import ts from "typescript";
import { afterEach, describe, expect, it } from "vitest";
import { runAddHero } from "../mcp/src/add-hero";
import { runMigrate } from "../mcp/src/migrate";

const fixtures: string[] = [];

afterEach(async () => {
  await Promise.all(fixtures.splice(0).map((path) => rm(path, { recursive: true, force: true })));
});

async function fixture(source: string) {
  const root = await mkdtemp(join(tmpdir(), "nova-migrate-regression-"));
  fixtures.push(root);
  await mkdir(join(root, "node_modules"));
  await symlink(resolve(import.meta.dirname, "../node_modules/typescript"), join(root, "node_modules/typescript"));
  await writeFile(join(root, "package.json"), '{"private":true}');
  const file = join(root, "Fixture.tsx");
  await writeFile(file, source);

  return { root, file };
}

describe("migration overlap and opaque header regressions", () => {
  it.each([false, true])("keeps MetricCard output parseable and idempotent, preserve=%s", async (preserve) => {
    const { root, file } = await fixture(`import { MetricCard } from '@nova-create-hub/components';
import { ArrowUUpLeftIcon } from '@phosphor-icons/react/ssr';
export const Page = () => <MetricCard variant="soft" label="Returned" value={3} icon={<ArrowUUpLeftIcon aria-hidden />} description="Items for revision" />;`);

    const first = await runMigrate({ root, write: true, preserve });
    const output = await readFile(file, "utf8");
    const parsed = ts.transpileModule(output, { reportDiagnostics: true, compilerOptions: { jsx: ts.JsxEmit.Preserve } });
    expect(parsed.diagnostics?.filter((entry) => entry.category === ts.DiagnosticCategory.Error)).toEqual([]);

    if (preserve) expect(output).toContain("descriptionAdornment=");
    else {
      expect(output).not.toContain("descriptionAdornment=");
      expect(first.notes.some((note) => note.message.includes("Pick a colour"))).toBe(false);
    }

    await runMigrate({ root, write: true, preserve });
    expect(await readFile(file, "utf8")).toBe(output);
  });

  it("does not insert duplicate search or notification controls beside wrappers and slots", async () => {
    const { root, file } = await fixture(`import { AppHeader, AppHeaderActions } from '@nova-create-hub/components';
export const Header = () => <AppHeader variant="plain"><HeaderSearch /><AppHeaderActions>{notifications}{profile}</AppHeaderActions></AppHeader>;`);

    const result = await runMigrate({ root, write: true, preserve: false });
    const output = await readFile(file, "utf8");
    expect(output).not.toContain("<AppHeaderSearch");
    expect(output).not.toContain("<AppHeaderNotifications");
    expect(result.notes.some((note) => /check.*header/i.test(note.message))).toBe(true);
  });
});

describe("installed component identities", () => {
  it.each(["@nova-create-hub/components"])("migrates existing %s imports without renaming their source", async library => {
    const { root, file } = await fixture(`import { Button } from '${library}'; export const Page = () => <Button variant="destructive">Remove</Button>;`);
    const result = await runMigrate({ root, write: true, preserve: false });
    const output = await readFile(file, "utf8");

    expect(result.filesChanged).toBe(1);
    expect(output).toContain(`from '${library}'`);
    expect(output).toContain('variant="primary-destructive"');
    await runMigrate({ root, write: true, preserve: false });
    expect(await readFile(file, "utf8")).toBe(output);
  });
});


it.each(["@nova-create-hub/components"])("adds a hero using the installed %s identity", async library => {
  for (const existingImport of [true, false]) {
    const { root, file } = await fixture(`${existingImport ? `import { MetricCard } from '${library}';` : "'use client';"} export function Dashboard() { return <main><h1>Home</h1></main>; }`);
    await writeFile(join(root, "package.json"), JSON.stringify({ private: true, dependencies: { [library]: "*" } }));
    await runAddHero({ root, files: [file], write: true, images: [], imports: [] });
    const output = await readFile(file, "utf8");

    expect(output).toContain("<HeroBanner");

    if (!existingImport) expect(output.startsWith("'use client';")).toBe(true);
    expect(output).toMatch(new RegExp(`from ["']${library}["']`));
    await runAddHero({ root, files: [file], write: true, images: [], imports: [] });
    expect(await readFile(file, "utf8")).toBe(output);
  }
});

it.each(["src", "apps/web/src"])("finds the declaring manifest above a target in %s", async folder => {
  const { root } = await fixture("export const unused = true;");
  const directory = join(root, folder);
  await mkdir(directory, { recursive: true });
  const owner = folder === "src" ? root : join(root, "apps/web");
  await writeFile(join(owner, "package.json"), JSON.stringify({ dependencies: { "@nova-create-hub/components": "*" } }));
  const file = join(directory, "Dashboard.tsx");
  await writeFile(file, "export function Dashboard() { return <main><h1>Home</h1></main>; }");
  await runAddHero({ root: folder === "src" ? directory : root, files: [file], write: true, images: [], imports: [] });
  expect(await readFile(file, "utf8")).toMatch(/from ["']@nova-create-hub\/components["']/);
});
