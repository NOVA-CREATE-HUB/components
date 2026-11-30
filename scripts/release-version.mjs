import { execFileSync, spawnSync } from "node:child_process";
import { appendFileSync, readFileSync, writeFileSync } from "node:fs";
import { collectPublicApi, gitEnvironment, latestRelease, selectRelease } from "./release-policy.mjs";

const preview = process.argv.includes("--preview");

if (!preview && !process.argv.includes("--prepare")) throw new Error("Use --preview or --prepare.");

const root = process.cwd();

const metadata = JSON.parse(readFileSync("package.json", "utf8"));

const branch = process.env.BRANCH ?? "dev";

// Set only by a manual Publish run. A registry 404 then means the package has never been published,
// provided no release tag says otherwise; without it a 404 stays an access error.
const firstPublication = process.env.FIRST_PUBLICATION === "true";

let registryMissing = false;

function git(...args) {
  return execFileSync("git", args, { cwd: root, env: gitEnvironment(), encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] }).trim();
}

function isAncestor(from, to) {
  const result = spawnSync("git", ["merge-base", "--is-ancestor", from, to], {
    cwd: root, env: gitEnvironment(), stdio: "pipe",
  });

  if (result.error || ![0, 1].includes(result.status)) throw new Error(`Cannot verify release ancestry from ${from} to ${to}.`);

  return result.status === 0;
}

function registry(...fields) {
  const result = spawnSync("npm", ["view", metadata.name, ...fields, "--json", "--registry", "https://npm.pkg.github.com"], {
    encoding: "utf8", stdio: ["ignore", "pipe", "pipe"],
  });

  if (result.error) throw result.error;

  if (result.status !== 0) {
    if (String(result.stderr).includes("E404")) {
      if (firstPublication) {
        registryMissing = true;

        return [];
      }

      throw new Error(`Registry E404 for ${metadata.name}; check package access. Automatic publishing does not infer first publication from registry errors.`);
    }

    throw new Error(`Cannot read ${metadata.name} publication metadata from GitHub Packages (npm status ${result.status}).`);
  }

  return JSON.parse(result.stdout);
}

const published = [registry("versions")].flat();

const latest = latestRelease(published);

git("-c", "credential.helper=", "-c", "credential.helper=!gh auth git-credential", "fetch", "--tags", "--no-recurse-submodules", "origin");

const head = git("rev-parse", "HEAD");

if (registryMissing) {
  const releaseTags = git("tag", "--list", "v*").split("\n").filter((tag) => latestRelease([tag.slice(1)]));

  if (releaseTags.length > 0) {
    throw new Error(`Registry E404 for ${metadata.name}, but release tags exist (${releaseTags.join(", ")}); this is not a first publication. Check package access.`);
  }
}

if (branch === "main" && latest && !isAncestor(`v${latest}`, head)) {
  throw new Error(`Release HEAD ${head} does not descend from published stable v${latest}; refusing to publish older or diverged code as latest.`);
}

const unpublished = git("for-each-ref", "--format=%(refname:strip=2) %(objectname) %(*objectname)", "refs/tags").split("\n").flatMap((line) => {
  const [tag, object, peeled] = line.split(" ");
  const version = tag.startsWith("v") ? tag.slice(1) : undefined;

  return version && latestRelease([version]) === version && !published.includes(version) ? [{ version, commit: peeled || object }] : [];
});

if (branch === "main") {
  const newer = unpublished.find((tag) => tag.commit !== head && isAncestor(head, tag.commit));

  if (newer) throw new Error(`Release HEAD ${head} is older than unpublished stable tag v${newer.version}; refusing to publish older code as latest.`);
}

const before = latest ? collectPublicApi(root, `v${latest}`) : { components: [], hooks: [], exports: [] };

const after = collectPublicApi(root, "HEAD");

const reserved = unpublished.filter((tag) => tag.commit !== head).map((tag) => tag.version);

const plan = selectRelease(metadata.version, published, before, after, preview ? "main" : branch, reserved);

const ownTags = unpublished.filter((tag) => tag.commit === head).map((tag) => tag.version);

if (branch === "main" && ownTags.length > 0 && (ownTags.length !== 1 || ownTags[0] !== plan.version)) {
  throw new Error(`HEAD already has unpublished tag ${ownTags.join(", ")}; refusing a different version ${plan.version}. Retry only the reserved version while it is still current.`);
}

const summary = [
  "## Components release plan",
  "",
  `Baseline: ${latest ? `v${latest}` : "first publication"}. ${preview ? "Stable target" : "Selected publication"}: **${plan.version}** (${plan.bump}). Automatic major releases are disabled.`,
  "",
  "| Public API | Stable | Current |",
  "| --- | ---: | ---: |",
  `| Components | ${before.components.length} | ${after.components.length} |`,
  `| Hooks | ${before.hooks.length} | ${after.hooks.length} |`,
  `| Runtime exports across entry points | ${before.exports.length} | ${after.exports.length} |`,
  "",
  `Added components: ${plan.componentAdditions.join(", ") || "none"}.`,
  `Added hooks: ${plan.hookAdditions.join(", ") || "none"}.`,
  `Added runtime exports: ${plan.added.join(", ") || "none"}.`,
  `Removed runtime exports: ${plan.removed.join(", ") || "none"}.`,
  `Skipped unpublished tags reserved by other commits: ${plan.skipped.join(", ") || "none"}.`,
  "What's new uses the committed, manually curated collection. Package publishing does not edit demo content.",
  "",
].join("\n");

if (!preview) {
  writeFileSync("package.json", JSON.stringify({ ...metadata, version: plan.version }, null, 2) + "\n");
}

console.log(summary);

if (process.env.GITHUB_STEP_SUMMARY) appendFileSync(process.env.GITHUB_STEP_SUMMARY, summary);

if (process.env.GITHUB_OUTPUT) appendFileSync(process.env.GITHUB_OUTPUT, `version=${plan.version}\ntag=${plan.tag}\n`);
