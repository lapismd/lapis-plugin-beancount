import { defineConfig } from "vitest/config";
import { storybookTest } from "@storybook/addon-vitest/vitest-plugin";
import { playwright } from "@vitest/browser-playwright";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import { hostSingletons } from "./config/singletons";
import { optimizePreviewDependencies } from "./config/preview-dependencies";

export default defineConfig({
  resolve: { dedupe: hostSingletons },
  optimizeDeps: optimizePreviewDependencies,
  esbuild: { target: "esnext" },
  test: {
    projects: [
      {
        test: {
          name: "unit",
          include: ["src/**/*.test.ts", "scripts/**/*.test.mjs"],
        },
      },
      {
        extends: true,
        plugins: [
          svelte({ preprocess: vitePreprocess() }),
          storybookTest({ configDir: ".storybook" }),
        ],
        test: {
          name: "storybook",
          setupFiles: [".storybook/vitest.setup.ts"],
          testTimeout: 60_000,
          browser: {
            enabled: true,
            headless: true,
            provider: playwright({}),
            instances: [
              { browser: "chromium", viewport: { width: 1440, height: 900 } },
            ],
          },
        },
      },
    ],
  },
});
