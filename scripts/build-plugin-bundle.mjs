import { execFileSync } from "node:child_process";
import { cp, copyFile, readFile, readdir } from "node:fs/promises";
import { join } from "node:path";
import { init, parse } from "es-module-lexer";

execFileSync(
  "pnpm",
  ["exec", "vite", "build", "--config", "vite.bundle.config.ts"],
  { stdio: "inherit" },
);
execFileSync("pnpm", ["build:native-bank"], { stdio: "inherit" });
await cp(".release/native", ".release/runtime/native", { recursive: true });
execFileSync(
  "pnpm",
  ["exec", "vite", "build", "--config", "vite.archive.config.ts"],
  { stdio: "inherit" },
);
await copyFile(
  "operation-catalog.json",
  ".release/runtime/native/ledger-operations.json",
);
await copyFile("manifest.json", ".release/runtime/manifest.json");
const runtimeStyles = await readFile(".release/runtime/styles.css", "utf8");
if (!runtimeStyles.includes(".beancount")) {
  throw Error("Runtime stylesheet is missing the Beancount application styles");
}
const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
const shared = new Set(
  manifest.lapis?.runtime?.entries?.workspace?.sharedDependencies ?? [],
);
await init;
async function audit(directory) {
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const file = join(directory, entry.name);
    if (entry.isDirectory()) await audit(file);
    else if (/\.[cm]?js$/.test(file)) {
      const [imports] = parse(await readFile(file, "utf8"));
      for (const item of imports) {
        const name = item.n;
        if (
          name &&
          !name.startsWith(".") &&
          !name.startsWith("/") &&
          !shared.has(name)
        ) {
          throw Error(`Undeclared shared runtime import ${name} in ${file}`);
        }
      }
    }
  }
}
await audit(".release/runtime");
console.log(
  `Built Beancount runtime with ${shared.size} declared host modules.`,
);
