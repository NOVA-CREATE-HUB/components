import { execFileSync } from "node:child_process";
import { chmodSync, existsSync, mkdtempSync, mkdirSync, readFileSync, realpathSync, rmSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { dirname, join } from "node:path";
import process from "node:process";
import { afterEach, describe, expect, it, vi } from "vitest";
import { collectPublicApi, gitEnvironment, selectRelease } from "./release-policy.mjs";

const directories = [];

const empty = { components: [], hooks: [], exports: [] };

function git(root, ...args) {
  return execFileSync("git", args, { cwd: root, env: gitEnvironment(), encoding: "utf8" }).trim();
}

function fixture() {
  const root = realpathSync(mkdtempSync(join(tmpdir(), "components-release-test-")));
  directories.push(root);
  git(root, "init", "--quiet");
  git(root, "config", "user.name", "Release tests");
  git(root, "config", "user.email", "release@example.invalid");

  return root;
}

function write(root, file, content) {
  mkdirSync(dirname(join(root, file)), { recursive: true });
  writeFileSync(join(root, file), content);
}

function commit(root) {
  git(root, "add", "src");
  git(root, "commit", "--quiet", "-m", "test: update public exports");

  return git(root, "rev-parse", "HEAD");
}

function registryVersionsFixture(root, versions) {
  if (!git(root, "remote").split("\n").includes("origin")) git(root, "remote", "add", "origin", root);

  write(root, "bin/npm", `#!/usr/bin/env node\nconsole.log(${JSON.stringify(JSON.stringify(versions))});\n`);
  chmodSync(join(root, "bin/npm"), 0o755);
  write(root, "bin/gh", "#!/usr/bin/env node\nprocess.exit(1);\n");
  chmodSync(join(root, "bin/gh"), 0o755);
}

function registryNotFoundFixture(root, pages, status = 0) {
  registryVersionsFixture(root, []);
  write(root, "bin/npm", '#!/usr/bin/env node\nconsole.error("npm error code E404"); process.exit(1);\n');
  write(root, "bin/gh", `#!/usr/bin/env node
const { writeFileSync } = require("node:fs");
writeFileSync("package-lookup.json", JSON.stringify(process.argv.slice(2)));
console.log(${JSON.stringify(JSON.stringify(pages))});
process.exit(${status});
`);
}

function runRelease(root, mode, extraEnvironment = {}) {
  const output = join(root, `${mode}.output`);
  const summary = join(root, `${mode}.summary`);
  execFileSync(process.execPath, [join(process.cwd(), "scripts/release-version.mjs"), mode], {
    cwd: root,
    env: { ...process.env, BRANCH: "main", PATH: `${join(root, "bin")}:${process.env.PATH}`, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary, ...extraEnvironment },
    stdio: "pipe",
  });

  return { output: readFileSync(output, "utf8"), summary: readFileSync(summary, "utf8") };
}

afterEach(() => {
  vi.unstubAllEnvs();

  for (const root of directories.splice(0)) rmSync(root, { recursive: true, force: true });
});

describe("release selection", () => {
  it("patches fixes without new public components or hooks", () => {
    expect(selectRelease("2.7.0", ["2.7.3"], empty, empty, "main").version).toBe("2.7.4");
  });

  it("uses a minor release for a new public component", () => {
    const after = { ...empty, components: ["NewControl"], exports: ["index#NewControl"] };
    expect(selectRelease("2.7.0", ["2.7.3"], empty, after, "main").version).toBe("2.8.0");
  });

  it("uses a minor release for a new public hook", () => {
    const after = { ...empty, hooks: ["useNewControl"], exports: ["index#useNewControl"] };
    expect(selectRelease("2.7.0", ["2.7.3"], empty, after, "main").version).toBe("2.8.0");
  });

  it("finds additions even when total counts stay the same", () => {
    const before = { ...empty, components: ["OldControl"], exports: ["index#OldControl"] };
    const after = { ...empty, components: ["NewControl"], exports: ["index#NewControl"] };
    expect(selectRelease("2.7.0", ["2.7.3"], before, after, "main").version).toBe("2.8.0");
  });

  it("reports removed public exports without choosing a major", () => {
    const before = { ...empty, hooks: ["useOldControl"], exports: ["index#useOldControl"] };
    const release = selectRelease("2.7.0", ["2.7.3"], before, empty, "main");
    expect(release.version).toBe("2.8.0");
    expect(release.removed).toEqual(["index#useOldControl"]);
  });

  it("keeps a requested minor floor and ignores a higher prerelease", () => {
    expect(selectRelease("2.7.0", ["2.6.1", "3.0.0-beta.0"], empty, empty, "main").version).toBe("2.7.0");
  });

  it("rejects a major floor instead of publishing it", () => {
    expect(() => selectRelease("3.0.0", ["2.6.1"], empty, empty, "main")).toThrow(/major/i);
  });

  it("increments betas within the selected minor", () => {
    const after = { ...empty, hooks: ["useNewControl"], exports: ["index#useNewControl"] };
    const published = ["2.7.3", "2.8.0-beta.0", "2.8.0-beta.2", "3.0.0-beta.0"];
    expect(selectRelease("2.7.0", published, empty, after, "dev").version).toBe("2.8.0-beta.3");
  });

  it("retains the configured initial version for the first publication", () => {
    expect(selectRelease("0.3.0", [], empty, empty, "main").version).toBe("0.3.0");
  });

  it.each(["main", "dev"])("skips failed-upload reservations without changing the release series on %s", (branch) => {
    const release = selectRelease("2.7.0", ["2.7.3", "2.7.6-beta.1"], empty, empty, branch, ["2.7.4", "2.7.5"]);
    expect(release.version).toBe(branch === "main" ? "2.7.6" : "2.7.6-beta.2");
    expect(release.bump).toBe("patch");
    expect(release.skipped).toEqual(["2.7.4", "2.7.5"]);
  });

  it("keeps an automatic minor in its selected series when its first tag is reserved", () => {
    const after = { ...empty, components: ["NewControl"], exports: ["index#NewControl"] };
    const release = selectRelease("2.7.0", ["2.7.3"], empty, after, "main", ["2.8.0"]);
    expect(release.version).toBe("2.8.1");
    expect(release.bump).toBe("minor");
  });

  it("can recover a failed first upload without moving its reserved tag", () => {
    expect(selectRelease("0.3.0", [], empty, empty, "main", ["0.3.0"]).version).toBe("0.3.1");
  });
});

describe("public API inventory", () => {
  it("keeps fixture commands inside the fixture when a hook exports its repository", () => {
    const outer = fixture();
    const inner = fixture();
    vi.stubEnv("GIT_DIR", join(outer, ".git"));
    vi.stubEnv("GIT_WORK_TREE", outer);
    expect(git(inner, "rev-parse", "--show-toplevel")).toBe(inner);
  });

  it("counts re-exported values and excludes types and private files", () => {
    const root = fixture();
    write(root, "src/index.ts", 'export { PublicControl as RenamedControl, useControl } from "./public"; export type { ControlProps } from "./public";');
    write(root, "src/public.tsx", "export interface ControlProps { value: string } export function PublicControl() { return null; } export const useControl = () => 1; export const PrivateControl = () => null;");
    write(root, "src/hooks/usePrivate.ts", "export const usePrivate = () => 1;");
    const revision = commit(root);
    expect(collectPublicApi(root, revision)).toEqual({
      components: ["RenamedControl"],
      hooks: ["useControl"],
      exports: ["src/index.ts#RenamedControl", "src/index.ts#useControl"],
    });
  });

  it("includes component subpaths even when the root does not re-export them", () => {
    const root = fixture();
    write(root, "src/index.ts", "export const buildControl = () => 1;");
    write(root, "src/components/new-control/index.ts", 'export { NewControl } from "./NewControl";');
    write(root, "src/components/new-control/NewControl.tsx", "export const NewControl = () => null;");
    const inventory = collectPublicApi(root, commit(root));
    expect(inventory.components).toEqual(["NewControl"]);
    expect(inventory.exports).toContain("src/components/new-control/index.ts#NewControl");
  });

  it("compares the exact release tree even when its tag is not an ancestor of dev", () => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    const previous = commit(root);
    write(root, "src/index.ts", "export const ExistingControl = () => null; export const NewControl = () => null;");
    const current = commit(root);
    const tree = git(root, "rev-parse", `${current}^{tree}`);
    const releaseCommit = git(root, "commit-tree", tree, "-p", previous, "-m", "test: publish release");
    git(root, "tag", "v2.7.0", releaseCommit);
    const before = collectPublicApi(root, "v2.7.0");
    const after = collectPublicApi(root, current);
    expect(selectRelease("2.7.0", ["2.7.0"], before, after, "dev").version).toBe("2.7.1-beta.0");
  });

  it("stops when the published release tag is unavailable", () => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    commit(root);
    expect(() => collectPublicApi(root, "v2.7.0")).toThrow(/v2\.7\.0/);
  });

  it("ignores a type-only re-export of a callable value", () => {
    const root = fixture();
    write(root, "src/index.ts", 'export type { CallableControl } from "./control"; export const existing = 1;');
    write(root, "src/control.tsx", "export const CallableControl = () => null;");
    const inventory = collectPublicApi(root, commit(root));
    expect(inventory.components).toEqual([]);
    expect(inventory.exports).toEqual(["src/index.ts#existing"]);
  });
});

describe("release preparation", () => {
  const manifest = { version: "2.7.0", series: "2.7", baseline: "2.6.1", baselineCommit: "previous", baselinePublishedAt: "2026-10-22T19:36:31Z", entries: [{ id: "existing" }] };

  it.each(["--preview", "--prepare"])("blocks a main retry older than a newer reserved tag in %s and permits the newer retry", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "A";');
    git(root, "tag", "v2.7.4", commit(root));
    write(root, "src/index.ts", 'export const ExistingControl = () => "B";');
    const older = commit(root);
    write(root, "src/index.ts", 'export const ExistingControl = () => "C";');
    const newer = commit(root);
    git(root, "tag", "v2.7.5", newer);
    git(root, "checkout", "--quiet", "--detach", older);
    registryVersionsFixture(root, ["2.7.4"]);
    const metadata = JSON.stringify({ name: "@example/components", version: "2.7.0" });
    write(root, "package.json", metadata);

    expect(() => runRelease(root, mode)).toThrow(/older than unpublished stable tag v2\.7\.5/);
    expect(readFileSync(join(root, "package.json"), "utf8")).toBe(metadata);
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
    expect(git(root, "rev-parse", "v2.7.5")).toBe(newer);

    git(root, "checkout", "--quiet", "--detach", newer);
    expect(runRelease(root, mode).output).toContain("version=2.7.5\n");
    expect(git(root, "rev-parse", "v2.7.5")).toBe(newer);
  });

  it.each(["--preview", "--prepare"])("skips a reservation on a diverged commit without blocking the main head in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "A";');
    const previous = commit(root);
    git(root, "tag", "v2.7.3", previous);
    write(root, "src/index.ts", 'export const ExistingControl = () => "main";');
    const current = commit(root);
    git(root, "checkout", "--quiet", "--detach", previous);
    write(root, "src/index.ts", 'export const ExistingControl = () => "diverged";');
    const other = commit(root);
    git(root, "tag", "v2.7.4", other);
    git(root, "checkout", "--quiet", "--detach", current);
    registryVersionsFixture(root, ["2.7.3"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(runRelease(root, mode).output).toContain("version=2.7.5\n");
    expect(git(root, "rev-parse", "v2.7.4")).toBe(other);
  });

  it.each([
    ["--preview", false], ["--prepare", false],
    ["--preview", true], ["--prepare", true],
  ])("refuses an old failed-upload retry in %s after a newer stable adds an export: %s", (mode, addedExport) => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "stable";');
    git(root, "tag", "v2.7.3", commit(root));
    write(root, "src/index.ts", 'export const ExistingControl = () => "A";');
    const abandoned = commit(root);
    git(root, "tag", "v2.7.4", abandoned);
    write(root, "src/index.ts", `export const ExistingControl = () => "B";${addedExport ? " export const NewControl = () => null;" : ""}`);
    const stable = commit(root);
    git(root, "tag", "v2.7.5", stable);
    git(root, "checkout", "--quiet", "--detach", abandoned);
    registryVersionsFixture(root, ["2.7.3", "2.7.5"]);
    const metadata = JSON.stringify({ name: "@example/components", version: "2.7.0" });
    write(root, "package.json", metadata);

    expect(() => runRelease(root, mode)).toThrow(/does not descend from.*v2\.7\.5/);
    expect(readFileSync(join(root, "package.json"), "utf8")).toBe(metadata);
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
    expect(git(root, "rev-parse", "v2.7.4")).toBe(abandoned);
    expect(git(root, "rev-parse", "v2.7.5")).toBe(stable);
  });

  it("refuses to assign a different version to a commit with an unpublished tag", () => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "stable";');
    git(root, "tag", "v2.7.5", commit(root));
    write(root, "src/index.ts", 'export const ExistingControl = () => "A";');
    const tagged = commit(root);
    git(root, "tag", "v2.7.4", tagged);
    registryVersionsFixture(root, ["2.7.5"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(() => runRelease(root, "--prepare")).toThrow(/unpublished tag.*2\.7\.4.*different version.*2\.7\.6/);
    expect(git(root, "rev-parse", "v2.7.4")).toBe(tagged);
    expect(existsSync(join(root, "--prepare.output"))).toBe(false);
  });

  it("refuses an ambiguous retry with two unpublished tags on HEAD", () => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "stable";');
    git(root, "tag", "v2.7.3", commit(root));
    write(root, "src/index.ts", 'export const ExistingControl = () => "retry";');
    const head = commit(root);
    git(root, "tag", "v2.7.4", head);
    git(root, "tag", "v2.7.5", head);
    registryVersionsFixture(root, ["2.7.3"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(() => runRelease(root, "--prepare")).toThrow(/unpublished tag.*2\.7\.4, 2\.7\.5/);
    expect(git(root, "rev-parse", "v2.7.4")).toBe(head);
    expect(git(root, "rev-parse", "v2.7.5")).toBe(head);
    expect(existsSync(join(root, "--prepare.output"))).toBe(false);
  });

  it.each(["--preview", "--prepare"])("rejects a diverged main head without a prior upload tag in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "previous";');
    const previous = commit(root);
    write(root, "src/index.ts", 'export const ExistingControl = () => "main";');
    git(root, "tag", "v2.7.5", commit(root));
    git(root, "checkout", "--quiet", "--detach", previous);
    write(root, "src/index.ts", 'export const ExistingControl = () => "diverged";');
    commit(root);
    registryVersionsFixture(root, ["2.7.5"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(() => runRelease(root, mode)).toThrow(/does not descend from.*v2\.7\.5/);
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
  });

  it("allows a beta from dev before the main release merge commit is merged back", () => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "previous";');
    const previous = commit(root);
    write(root, "src/index.ts", 'export const ExistingControl = () => "current";');
    const current = commit(root);
    const tree = git(root, "rev-parse", `${current}^{tree}`);
    const stable = git(root, "commit-tree", tree, "-p", previous, "-m", "test: publish release");
    git(root, "tag", "v2.7.5", stable);
    registryVersionsFixture(root, ["2.7.5"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(runRelease(root, "--prepare", { BRANCH: "dev" }).output).toContain("version=2.7.6-beta.0\n");
    expect(git(root, "rev-parse", "HEAD")).toBe(current);
  });

  it.each(["--preview", "--prepare"])("rejects a registry 404 without consulting the package catalogue in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    const head = commit(root);
    git(root, "tag", "v2.7.3", head);
    registryNotFoundFixture(root, [[{ name: "kit" }], [{ name: "components" }]]);
    const metadata = JSON.stringify({ name: "@example/components", version: "2.7.0" });
    write(root, "package.json", metadata);

    expect(() => runRelease(root, mode)).toThrow(/Registry E404.*check package access/i);
    expect(readFileSync(join(root, "package.json"), "utf8")).toBe(metadata);
    expect(git(root, "tag", "--list")).toBe("v2.7.3");
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
    expect(existsSync(join(root, "package-lookup.json"))).toBe(false);
  });

  it.each(["--preview", "--prepare"])("rejects a registry 404 even when a restricted catalogue would hide the package in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    commit(root);
    registryNotFoundFixture(root, [[{ name: "kit" }], []]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(() => runRelease(root, mode)).toThrow(/Registry E404.*check package access/i);
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
    expect(existsSync(join(root, "package-lookup.json"))).toBe(false);
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe("2.7.0");
  });

  it.each(["--preview", "--prepare"])("publishes the package version first when a manual run opts in and no release tag exists in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    commit(root);
    registryNotFoundFixture(root, []);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "1.0.0" }));

    const { output, summary } = runRelease(root, mode, { FIRST_PUBLICATION: "true" });

    expect(output).toBe("version=1.0.0\ntag=latest\n");
    expect(summary).toMatch(/Baseline: first publication/);
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe("1.0.0");
  });

  it.each(["--preview", "--prepare"])("still rejects a registry 404 with the opt-in when release tags exist in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    git(root, "tag", "v2.7.3", commit(root));
    registryNotFoundFixture(root, []);
    const metadata = JSON.stringify({ name: "@example/components", version: "2.7.0" });
    write(root, "package.json", metadata);

    expect(() => runRelease(root, mode, { FIRST_PUBLICATION: "true" })).toThrow(/release tags exist.*not a first publication/i);
    expect(readFileSync(join(root, "package.json"), "utf8")).toBe(metadata);
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
  });

  it.each(["--preview", "--prepare"])("ignores an opt-in value other than true in %s", (mode) => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    commit(root);
    registryNotFoundFixture(root, []);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "1.0.0" }));

    expect(() => runRelease(root, mode, { FIRST_PUBLICATION: "1" })).toThrow(/Registry E404.*check package access/i);
  });

  it.each([
    ["--preview", [], 1], ["--prepare", [], 1],
    ["--preview", [], 0], ["--prepare", [], 0],
    ["--preview", [[{}]], 0], ["--prepare", [[{}]], 0],
    ["--preview", { message: "Not Found" }, 0], ["--prepare", { message: "Not Found" }, 0],
  ])("never uses catalogue visibility to recover a registry 404 in %s (%j, %s)", (mode, pages, status) => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    commit(root);
    registryNotFoundFixture(root, pages, status);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));

    expect(() => runRelease(root, mode)).toThrow(/Registry E404.*check package access/i);
    expect(existsSync(join(root, `${mode}.output`))).toBe(false);
    expect(existsSync(join(root, "package-lookup.json"))).toBe(false);
  });

  it.each([false, true])("uses the registry baseline for preview and publication after a failed upload with a later commit %s", (laterCommit) => {
    const root = fixture();
    write(root, "src/index.ts", 'export const ExistingControl = () => "stable";');
    git(root, "tag", "v2.7.3", commit(root));
    write(root, "src/index.ts", 'export const ExistingControl = () => "A";');
    const abandoned = commit(root);
    git(root, "tag", "v2.7.4", abandoned);

    if (laterCommit) {
      write(root, "src/index.ts", 'export const ExistingControl = () => "B";');
      commit(root);
    }

    registryVersionsFixture(root, ["2.7.3"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    write(root, "demo/data/current-release.json", JSON.stringify(manifest));
    const expected = laterCommit ? "2.7.5" : "2.7.4";
    const preview = runRelease(root, "--preview");
    expect(preview.output).toContain(`version=${expected}\n`);
    expect(preview.summary).toContain("Baseline: v2.7.3.");
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe("2.7.0");
    const prepared = runRelease(root, "--prepare");
    expect(prepared.output).toContain(`version=${expected}\n`);
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe(expected);
    expect(readFileSync(join(root, "demo/data/current-release.json"), "utf8")).toBe(JSON.stringify(manifest));
    expect(git(root, "rev-parse", "v2.7.4")).toBe(abandoned);
  });

  it("prepares an automatic minor without a demo manifest or packages-history API", () => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    git(root, "tag", "v2.7.3", commit(root));
    write(root, "src/index.ts", "export const ExistingControl = () => null; export const NewControl = () => null;");
    commit(root);
    registryVersionsFixture(root, ["2.7.3", "2.8.0-beta.2"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    expect(() => runRelease(root, "--prepare", { BRANCH: "dev" })).not.toThrow();
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe("2.8.0-beta.3");
    expect(existsSync(join(root, "demo/data/current-release.json"))).toBe(false);
  });

  it("refuses to guess a preview from tags when the registry cannot be read", () => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    git(root, "tag", "v2.7.3", commit(root));
    registryVersionsFixture(root, ["2.7.3"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    write(root, "bin/npm", '#!/usr/bin/env node\nconsole.error("E503"); process.exit(1);\n');
    expect(() => runRelease(root, "--preview")).toThrow(/Cannot read.*publication metadata/);
  });

  it("previews a real git diff and writes counts without stamping source files", () => {
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    const stable = commit(root);
    git(root, "tag", "v2.7.3", stable);
    write(root, "src/index.ts", "export const ExistingControl = () => null; export const NewControl = () => null;");
    commit(root);
    registryVersionsFixture(root, ["2.7.3"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    const output = join(root, "output");
    const summary = join(root, "summary");
    const script = join(process.cwd(), "scripts/release-version.mjs");
    execFileSync(process.execPath, [script, "--preview"], {
      cwd: root,
      env: { ...process.env, BRANCH: "dev", PATH: `${join(root, "bin")}:${process.env.PATH}`, GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: summary },
    });
    expect(existsSync(output)).toBe(true);
    expect(readFileSync(output, "utf8")).toContain("version=2.8.0\n");
    expect(readFileSync(summary, "utf8")).toContain("| Components | 1 | 2 |");
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe("2.7.0");
  });

  it("ignores inherited repository context while previewing another repository", () => {
    const outer = fixture();
    write(outer, "src/index.ts", "export const OtherControl = () => null;");
    const outerHead = commit(outer);
    git(outer, "tag", "v4.0.0", outerHead);
    const root = fixture();
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    git(root, "tag", "v2.7.3", commit(root));
    write(root, "src/index.ts", "export const ExistingControl = () => null; export const NewControl = () => null;");
    commit(root);
    registryVersionsFixture(root, ["2.7.3"]);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    const output = join(root, "output");
    execFileSync(process.execPath, [join(process.cwd(), "scripts/release-version.mjs"), "--preview"], {
      cwd: root,
      env: { ...process.env, BRANCH: "main", PATH: `${join(root, "bin")}:${process.env.PATH}`, GIT_DIR: join(outer, ".git"), GIT_WORK_TREE: outer, GIT_INDEX_FILE: join(outer, ".git/index"), GITHUB_OUTPUT: output, GITHUB_STEP_SUMMARY: join(root, "summary") },
    });
    expect(readFileSync(output, "utf8")).toContain("version=2.8.0\n");
    expect(git(outer, "rev-parse", "HEAD")).toBe(outerHead);
    expect(git(outer, "tag", "--list")).toBe("v4.0.0");
  });

  it("prepares a registry-backed beta and preserves the curated demo collection", () => {
    const root = fixture();
    git(root, "remote", "add", "origin", root);
    write(root, "src/index.ts", "export const ExistingControl = () => null;");
    const stable = commit(root);
    git(root, "tag", "v2.7.3", stable);
    write(root, "src/index.ts", "export const ExistingControl = () => null; export const NewControl = () => null;");
    commit(root);
    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    write(root, "demo/data/current-release.json", JSON.stringify(manifest));
    registryVersionsFixture(root, ["2.7.3", "2.8.0-beta.2", "3.0.0-beta.0"]);
    execFileSync(process.execPath, [join(process.cwd(), "scripts/release-version.mjs"), "--prepare"], {
      cwd: root,
      env: { ...process.env, BRANCH: "dev", PATH: `${join(root, "bin")}:${process.env.PATH}`, GITHUB_OUTPUT: join(root, "output"), GITHUB_STEP_SUMMARY: join(root, "summary") },
    });
    expect(JSON.parse(readFileSync(join(root, "package.json"), "utf8")).version).toBe("2.8.0-beta.3");
    expect(readFileSync(join(root, "demo/data/current-release.json"), "utf8")).toBe(JSON.stringify(manifest));
  });

  it.each(["--preview", "--prepare"])("refreshes published stable tags created after checkout in %s", (mode) => {
    const origin = fixture();
    write(origin, "src/index.ts", "export const ExistingControl = () => null;");
    const previous = commit(origin);
    git(origin, "tag", "v2.7.3", previous);
    write(origin, "src/index.ts", "export const ExistingControl = () => null; export const NewControl = () => null;");
    const stable = commit(origin);
    const root = fixture();
    git(root, "remote", "add", "origin", origin);
    git(root, "fetch", "--quiet", "--no-tags", "origin", "HEAD");
    git(root, "checkout", "--quiet", "--detach", "FETCH_HEAD");
    git(origin, "tag", "v2.8.0", stable);

    write(root, "package.json", JSON.stringify({ name: "@example/components", version: "2.7.0" }));
    write(root, "demo/data/current-release.json", JSON.stringify(manifest));
    registryVersionsFixture(root, ["2.7.3", "2.8.0"]);
    const gitExecutable = execFileSync("which", ["git"], { encoding: "utf8" }).trim();

    write(root, "bin/git", `#!/usr/bin/env node
const { spawnSync } = require("node:child_process");
const args = process.argv.slice(2);
if (args.includes("fetch") && !args.includes("credential.helper=!gh auth git-credential")) process.exit(1);
const result = spawnSync(${JSON.stringify(gitExecutable)}, args, { stdio: "inherit" });
process.exit(result.status ?? 1);
`);
    chmodSync(join(root, "bin/git"), 0o755);
    execFileSync(process.execPath, [join(process.cwd(), "scripts/release-version.mjs"), mode], {
      cwd: root,
      env: { ...process.env, BRANCH: "main", PATH: `${join(root, "bin")}:${process.env.PATH}`, GITHUB_OUTPUT: join(root, "output"), GITHUB_STEP_SUMMARY: join(root, "summary") },
      stdio: "pipe",
    });
    expect(readFileSync(join(root, "output"), "utf8")).toContain("version=2.8.1\n");
    expect(readFileSync(join(root, "demo/data/current-release.json"), "utf8")).toBe(JSON.stringify(manifest));
  });
});

describe("publication ordering", () => {
  const workflow = readFileSync(join(process.cwd(), ".github/workflows/publish.yml"), "utf8");

  function tagCommand() {
    const step = workflow.split("      - name: Tag the release\n")[1].split("\n      - ")[0];
    const run = step.split("        run: ")[1];

    return run.startsWith("|\n") ? run.slice(2).split("\n").map((line) => line.slice(10)).join("\n") : run.trim();
  }

  it("records the stable tag before uploading the package", () => {
    expect(workflow.indexOf("- name: Tag the release\n")).toBeLessThan(workflow.indexOf("- name: Publish\n"));
  });

  it("runs the publish gates before creating a tag", () => {
    expect(workflow).toContain("run: pnpm run prepublishOnly\n");
    expect(workflow.indexOf("run: pnpm run prepublishOnly\n")).toBeLessThan(workflow.indexOf("- name: Tag the release\n"));
    expect(workflow).toContain('pnpm publish --ignore-scripts --no-git-checks --tag "$TAG"');
  });

  it.each([undefined, "release-commit", "different-commit"])("safely handles the release tag already pointing at %s", (existing) => {
    const root = fixture();
    const tag = join(root, "tag.json");

    if (existing) writeFileSync(tag, JSON.stringify({ ref: "refs/tags/v2.8.0", object: { sha: existing } }));

    write(root, "bin/gh", `#!/usr/bin/env node
const { existsSync, readFileSync, writeFileSync } = require("node:fs");
const path = process.env.TEST_TAG_FILE;
if (process.argv[3].endsWith("/git/refs")) {
  if (existsSync(path)) process.exit(1);
  const ref = process.argv.find((argument) => argument.startsWith("ref=")).slice(4);
  const sha = process.argv.find((argument) => argument.startsWith("sha=")).slice(4);
  writeFileSync(path, JSON.stringify({ ref, object: { sha } }));
} else {
  if (!existsSync(path)) process.exit(1);
  console.log(JSON.parse(readFileSync(path, "utf8")).object.sha);
}
`);
    chmodSync(join(root, "bin/gh"), 0o755);

    const run = () => execFileSync("bash", ["-e", "-c", tagCommand()], {
      cwd: root,
      env: { ...process.env, PATH: `${join(root, "bin")}:${process.env.PATH}`, TEST_TAG_FILE: tag, GITHUB_REPOSITORY: "example/components", GITHUB_SHA: "release-commit", VERSION: "2.8.0" },
      stdio: "pipe",
    });

    if (existing === "different-commit") expect(run).toThrow();
    else expect(run).not.toThrow();

    expect(JSON.parse(readFileSync(tag, "utf8"))).toEqual({ ref: "refs/tags/v2.8.0", object: { sha: existing ?? "release-commit" } });
  });
});
