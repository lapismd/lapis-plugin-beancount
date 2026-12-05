import { defineConfig } from "vite";

export default defineConfig({
  publicDir: false,
  plugins: [
    {
      name: "self-contained-ledger-read-module",
      generateBundle(_, bundle) {
        const outputs = Object.values(bundle);
        const chunk = outputs[0];
        if (
          outputs.length !== 1 ||
          chunk?.type !== "chunk" ||
          chunk.imports.length ||
          chunk.dynamicImports.length
        ) {
          throw new Error(
            "Ledger archive operations must bundle into one self-contained module",
          );
        }
      },
    },
  ],
  build: {
    target: "es2022",
    outDir: ".release/runtime/native",
    emptyOutDir: false,
    lib: {
      entry: "src/lib/operation-provider.ts",
      formats: ["es"],
      fileName: () => "ledger-operations.mjs",
    },
  },
});
