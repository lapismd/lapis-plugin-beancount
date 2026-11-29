import { createRequire } from "node:module";
import { rendererHostModulePlugin } from "@lapis-notes/api/build/vite";
import { pluginHostModuleRegistry } from "@lapis-notes/api/plugin-host-modules";
import { svelte } from "@sveltejs/vite-plugin-svelte";
import { defineConfig } from "vite";

const require = createRequire(import.meta.url);
const sharedDependencies = new Set<string>(
  require("./manifest.json").lapis.runtime.entries.workspace.sharedDependencies,
);

export default defineConfig({
  base: "./",
  define: { "process.env.NODE_ENV": JSON.stringify("production") },
  plugins: [
    rendererHostModulePlugin({
      mode: "plugin",
      svelteVersion: require("svelte/package.json").version,
    }),
    svelte(),
  ],
  build: {
    target: "es2022",
    outDir: ".release/runtime",
    emptyOutDir: true,
    lib: {
      entry: "src/lib/runtime.ts",
      formats: ["es"],
      fileName: () => "main.mjs",
      cssFileName: "styles",
    },
    rollupOptions: {
      external: (specifier) => {
        const host = pluginHostModuleRegistry[specifier];
        return Boolean(
          sharedDependencies.has(specifier) &&
            host?.public &&
            host.platforms.includes("web"),
        );
      },
    },
  },
});
