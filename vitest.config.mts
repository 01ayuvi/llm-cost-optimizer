import { fileURLToPath } from "node:url";
import { defineConfig } from "vitest/config";

// Teaches the tests the "@/" shortcut that tsconfig.json gives the rest of the code.
export default defineConfig({
  resolve: { alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) } },
});
