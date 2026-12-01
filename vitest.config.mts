import { defineConfig } from "vitest/config";
import { fileURLToPath } from "node:url";

// Vitest runs the *.test.ts files. The alias lets tests use the same "@/..."
// imports as the app (the app gets this from tsconfig.json).
export default defineConfig({
  resolve: {
    alias: { "@": fileURLToPath(new URL("./src", import.meta.url)) },
  },
  test: {
    include: ["src/**/*.test.ts"],
  },
});
