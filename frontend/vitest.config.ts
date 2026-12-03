import { fileURLToPath } from "node:url";
import react from "@vitejs/plugin-react";
import { defineConfig } from "vitest/config";

export default defineConfig({
  plugins: [react()],
  resolve: {
    alias: {
      "@": fileURLToPath(new URL("./src", import.meta.url)),
    },
  },
  test: {
    environment: "jsdom",
    globals: true,
    // ESLint-based design tests start a linter (several seconds under load).
    testTimeout: 30_000,
    setupFiles: ["./src/test/setup.ts"],
  },
});
