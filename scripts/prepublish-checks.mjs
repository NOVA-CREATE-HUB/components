import { spawnSync } from "node:child_process";

const isContinuousIntegration = process.env.CI === "true" || process.env.CI === "1";

const checks = [
  "generate:tokens",
  "lint:css",
  "lint",
  "typecheck",
  ...(isContinuousIntegration ? [] : ["rules:check"]),
  isContinuousIntegration ? "test:runtime" : "test",
  "test:types",
  "build",
];

for (const check of checks) {
  const result = spawnSync("pnpm", ["run", check], {
    stdio: "inherit",
    shell: process.platform === "win32",
  });

  if (result.error) throw result.error;

  if (result.status !== 0) process.exit(result.status ?? 1);
}
