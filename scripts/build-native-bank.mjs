import { build } from "vite";
import { cp, mkdir, readFile, readdir } from "node:fs/promises";
import { createRequire } from "node:module";
import { dirname, join } from "node:path";
import { init, parse } from "es-module-lexer";

await build({
  configFile: false,
  build: {
    target: "es2022",
    outDir: ".release/native",
    emptyOutDir: true,
    minify: "esbuild",
    lib: {
      entry: "src/native/bootstrap.mjs",
      formats: ["es"],
      fileName: () => "lunchflow.mjs",
    },
  },
});
const source = await readFile(".release/native/lunchflow.mjs", "utf8");
await init;
const [imports] = parse(source);
if (
  Buffer.byteLength(source) > 1024 * 1024 ||
  imports.some(({ d }) => d !== -2)
) {
  throw Error("Native bank module must be self-contained and at most 1 MiB");
}

const require = createRequire(import.meta.url);
for (const name of [
  "core-js-pure",
  "luxon",
  "@beancount-js/connector-lunchflow",
]) {
  const entry = require.resolve(name);
  let root = dirname(entry);
  for (;;) {
    try {
      const manifest = JSON.parse(
        await readFile(join(root, "package.json"), "utf8"),
      );
      if (manifest.name === name) break;
    } catch {}
    const parent = dirname(root);
    if (parent === root) throw Error(`Package root unavailable: ${name}`);
    root = parent;
  }
  const destination = `.release/native/licenses/${name.replaceAll("/", "-")}`;
  await mkdir(destination, { recursive: true });
  await cp(join(root, "package.json"), join(destination, "package.json"));
  for (const filename of await readdir(root)) {
    if (/^(LICENSE|NOTICE)(\.|$)/i.test(filename))
      await cp(join(root, filename), join(destination, filename));
  }
}
await mkdir("dist/native", { recursive: true });
await cp(".release/native", "dist/native", { recursive: true });
