import type { StorybookConfig } from "@storybook/svelte-vite";
import { svelte, vitePreprocess } from "@sveltejs/vite-plugin-svelte";
import tailwindcss from "@tailwindcss/vite";
import { mergeConfig } from "vite";
import { hostSingletons } from "../config/singletons.ts";
import { browserModuleAudit } from "../config/browser-module-audit.ts";
import { optimizePreviewDependencies } from "../config/preview-dependencies.ts";

const config: StorybookConfig = {
  stories: ["../stories/**/*.mdx", "../src/**/*.stories.svelte"],
  addons: [
    "@storybook/addon-docs",
    "@storybook/addon-a11y",
    "@storybook/addon-svelte-csf",
    "@storybook/addon-vitest",
  ],
  framework: "@storybook/svelte-vite",
  viteFinal: async (config) => {
    const merged = mergeConfig(config, {
      resolve: { dedupe: hostSingletons },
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
