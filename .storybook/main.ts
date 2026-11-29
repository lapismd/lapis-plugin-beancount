import type { StorybookConfig } from "@storybook/svelte-vite";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { mkdirSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { mergeConfig } from "vite";
import { hostSingletons } from "../config/singletons.ts";
import { browserModuleAudit } from "../config/browser-module-audit.ts";
import { optimizePreviewDependencies } from "../config/preview-dependencies.ts";

const repoRoot = fileURLToPath(new URL("../", import.meta.url));
mkdirSync(new URL("../.local/visual-delta/artifacts", import.meta.url), {
  recursive: true,
});

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../src/**/*.stories.@(js|ts|svelte)"],
  addons: [
    {
      name: "@lapismd/storybook-addon-visual-delta",
      options: {
        visualDelta: {
          snapshotDir: ".local/visual-delta/artifacts",
          readOnly: true,
          affectedTests: false,
        },
      },
    },
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-svelte-csf",
    "@storybook/addon-vitest",
  ],
  framework: { name: "@storybook/svelte-vite", options: {} },
  viteFinal: async (config) => {
    const merged = mergeConfig(config, {
      resolve: {
        conditions: ["svelte", "module", "browser", "development"],
        dedupe: hostSingletons,
        alias: {
          "@internationalized/date": fileURLToPath(
            new URL("../node_modules/@internationalized/date", import.meta.url),
          ),
        },
      },
      server: {
        fs: { allow: [repoRoot] },
        watch: {
          ignored: ["**/.local/**", "**/spec/book/**", "**/storybook-static/**"],
        },
      },
      esbuild: { target: "esnext" },
      optimizeDeps: optimizePreviewDependencies,
      build: { target: "esnext" },
    });
    merged.plugins = [
      ...(!process.env.VITEST
        ? [svelte({ preprocess: vitePreprocess() })]
        : []),
      ...(merged.plugins ?? []),
      tailwindcss(),
      browserModuleAudit(),
    ];
    return merged;
  },
};

export default config;
