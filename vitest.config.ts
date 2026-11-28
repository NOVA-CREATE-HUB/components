import { configDefaults, defineConfig } from "vitest/config";
import react from "@vitejs/plugin-react";
import { resolve } from "path";

export default defineConfig({
  plugins: [react()],
  test: {
    environment: "jsdom",
    // The repo-rule tests run under `node --test` (see the `test` script), not Vitest.
    exclude: [...configDefaults.exclude, ".worktrees/**", "tools/repo-rules/**"],
    setupFiles: ["./src/test/setup.ts"],
    css: true,
    pool: "threads",
    maxWorkers: 4,
    // Typing tests run slowly when many agents share the machine.
    testTimeout: 30000,
  },
  resolve: {
    alias: {
      "@nova-create-hub/components": resolve(import.meta.dirname, "src/index.ts"),
    },
  },
});
