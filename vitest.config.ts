import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Without this file vitest loads vite.config.ts, whose router plugin rewrites routeTree.gen.ts.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
  test: { environment: "node" },
});
