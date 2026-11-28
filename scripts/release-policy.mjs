import { execFileSync } from "node:child_process";
import { dirname, join, resolve, sep } from "node:path";
import process from "node:process";
import ts from "typescript";

const releaseNumber = /^(0|[1-9]\d*)\.(0|[1-9]\d*)\.(0|[1-9]\d*)$/;

const maxSourceBytes = 64 * 1024 * 1024;

export function gitEnvironment() {
  const environment = { ...process.env };

  for (const name of Object.keys(environment)) {
    if (name.startsWith("GIT_")) delete environment[name];
  }

  return environment;
}

export function compareVersions(left, right) {
  const leftParts = left.split(".").map(Number);
  const rightParts = right.split(".").map(Number);

  return leftParts[0] - rightParts[0] || leftParts[1] - rightParts[1] || leftParts[2] - rightParts[2];
}

export function latestRelease(published) {
  return published.filter((version) => releaseNumber.test(version)).sort(compareVersions).at(-1);
}

function addedNames(before, after) {
  const existing = new Set(before);

  return after.filter((name) => !existing.has(name)).sort();
}

export function selectRelease(floor, published, before, after, branch, reserved = []) {
  if (!releaseNumber.test(floor)) throw new Error(`Invalid release floor ${floor}; CI adds beta suffixes.`);
  const latest = latestRelease(published);
  const added = addedNames(before.exports, after.exports);
  const removed = addedNames(after.exports, before.exports);
  const componentAdditions = addedNames(before.components, after.components);
  const hookAdditions = addedNames(before.hooks, after.hooks);
  const minor = added.length > 0 || removed.length > 0 || componentAdditions.length > 0 || hookAdditions.length > 0;
  let target = floor;

  if (latest) {
    const [major, previousMinor, patch] = latest.split(".").map(Number);

    if (Number(floor.split(".")[0]) > major) {
      throw new Error(`Automatic major releases are disabled: floor ${floor}, latest stable ${latest}.`);
    }

    const candidate = minor ? `${major}.${previousMinor + 1}.0` : `${major}.${previousMinor}.${patch + 1}`;
    target = compareVersions(floor, candidate) > 0 ? floor : candidate;
  }

  const reservations = new Set(reserved.filter((version) => releaseNumber.test(version) && !published.includes(version)));
  const skipped = [];

  while (reservations.has(target)) {
    skipped.push(target);
    const [major, minorVersion, patch] = target.split(".").map(Number);
    target = `${major}.${minorVersion}.${patch + 1}`;
  }

  const tag = branch === "main" ? "latest" : "beta";
  let version = target;

  if (tag === "beta") {
    const prefix = `${target}-beta.`;

    const ordinals = published.flatMap((existing) => {
      if (!existing.startsWith(prefix)) return [];
      const suffix = existing.slice(prefix.length);

      return /^\d+$/.test(suffix) ? [Number(suffix)] : [];
    });

    version = `${prefix}${ordinals.length > 0 ? Math.max(...ordinals) + 1 : 0}`;
  }

  const bump = latest ? (target.split(".")[1] !== latest.split(".")[1] ? "minor" : "patch") : "initial";

  return { version, target, tag, latest, bump, added, removed, componentAdditions, hookAdditions, skipped };
}

function gitSources(root, ref) {
  const tree = execFileSync("git", ["ls-tree", "-r", "-z", ref, "--", "src"], {
    cwd: root, env: gitEnvironment(), encoding: "utf8", maxBuffer: maxSourceBytes, stdio: ["ignore", "pipe", "pipe"],
  });

  const files = tree.split("\0").flatMap((entry) => {
    const boundary = entry.indexOf("\t");

    if (boundary < 0) return [];
    const [, kind, hash] = entry.slice(0, boundary).split(" ");
    const file = entry.slice(boundary + 1);

    return kind === "blob" && /\.[jt]sx?$/.test(file) ? [{ file, hash }] : [];
  });

  const blobs = execFileSync("git", ["cat-file", "--batch"], {
    cwd: root, env: gitEnvironment(), input: files.map((file) => file.hash).join("\n") + "\n", maxBuffer: maxSourceBytes,
  });

  const sources = new Map();
  let offset = 0;

  for (const file of files) {
    const end = blobs.indexOf("\n", offset);
    const [, kind, length] = blobs.subarray(offset, end).toString().split(" ");

    if (kind !== "blob") throw new Error(`Cannot read ${ref}:${file.file}.`);
    const start = end + 1;
    const stop = start + Number(length);
    sources.set(file.file, blobs.subarray(start, stop).toString());
    offset = stop + 1;
  }

  return sources;
}

export function collectPublicApi(root, ref) {
  const sources = gitSources(root, ref);
  const roots = new Set(["src/index.ts", "src/next-index.ts", "src/router-adapter.ts", "src/react-router.ts"]);

  for (const file of sources.keys()) {
    if (/^src\/components\/[^/]+\/index\.tsx?$/.test(file)) roots.add(file);
  }

  const entries = [...roots].filter((file) => sources.has(file));

  if (entries.length === 0) throw new Error(`No public entry points at ${ref}.`);
  const absoluteSources = new Map([...sources].map(([file, content]) => [resolve(root, file), content]));
  const sourceRoot = resolve(root, "src");
  const isSource = (file) => file === sourceRoot || file.startsWith(`${sourceRoot}${sep}`);
  const directories = new Set([sourceRoot]);

  for (const file of absoluteSources.keys()) {
    let directory = dirname(file);

    while (isSource(directory)) {
      directories.add(directory);
      directory = dirname(directory);
    }
  }

  const options = { jsx: ts.JsxEmit.ReactJSX, module: ts.ModuleKind.ESNext, moduleResolution: ts.ModuleResolutionKind.Bundler, skipLibCheck: true, noEmit: true };
  const original = ts.createCompilerHost(options);
  const readFile = (file) => isSource(file) ? absoluteSources.get(file) : original.readFile(file);

  const host = {
    ...original,
    readFile,
    fileExists: (file) => isSource(file) ? absoluteSources.has(file) : original.fileExists(file),
    directoryExists: (file) => isSource(file) ? directories.has(file) : original.directoryExists(file),
    getSourceFile: (file, languageVersion) => {
      const content = readFile(file);

      return content === undefined ? undefined : ts.createSourceFile(file, content, languageVersion, true);
    },
  };

  const program = ts.createProgram(entries.map((file) => join(root, file)), options, host);
  const checker = program.getTypeChecker();
  const components = new Set();
  const hooks = new Set();
  const exported = new Set();

  for (const entry of entries) {
    const source = program.getSourceFile(join(root, entry));
    const module = source && checker.getSymbolAtLocation(source);

    if (!module) throw new Error(`Cannot inspect public entry ${ref}:${entry}.`);

    for (const symbol of checker.getExportsOfModule(module)) {
      if (symbol.declarations?.some((node) => ts.isExportSpecifier(node) && (node.isTypeOnly || node.parent.parent.isTypeOnly))) continue;
      const value = symbol.flags & ts.SymbolFlags.Alias ? checker.getAliasedSymbol(symbol) : symbol;

      if (!(value.flags & ts.SymbolFlags.Value)) continue;
      const name = symbol.getName();
      exported.add(`${entry}#${name}`);
      const declaration = value.valueDeclaration ?? value.declarations?.[0] ?? source;
      const callable = checker.getTypeOfSymbolAtLocation(value, declaration).getCallSignatures().length > 0;

      if (callable && /^use[A-Z\d]/.test(name)) hooks.add(name);
      else if (callable && /^[A-Z]/.test(name)) components.add(name);
    }
  }

  return { components: [...components].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), hooks: [...hooks].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)), exports: [...exported].sort((a, b) => (a < b ? -1 : a > b ? 1 : 0)) };
}
