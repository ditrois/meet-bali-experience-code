import path from "node:path";
import {
  cloudflareTest,
  readD1Migrations,
} from "@cloudflare/vitest-plugin";
import { defineConfig } from "vitest/config";
import tsconfigPaths from "vite-tsconfig-paths";

export default defineConfig(async () => {
  const migrations = await readD1Migrations(path.join(__dirname, "drizzle/migrations"));

  return {
    plugins: [
      tsconfigPaths(),
      cloudflareTest({
        remoteBindings: false,
        wrangler: { configPath: "./wrangler.jsonc" },
        miniflare: {
          compatibilityDate: "2025-07-12",
          bindings: { TEST_MIGRATIONS: migrations },
        },
      }),
    ],
    test: {
      include: ["test/**/*.{test,spec}.ts"],
      setupFiles: ["./test/apply-migrations.ts"],
    },
  };
});
