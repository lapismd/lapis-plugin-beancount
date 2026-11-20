import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import {
  mkdirSync,
  mkdtempSync,
  readdirSync,
  readFileSync,
  writeFileSync,
} from "node:fs";
import { join, resolve } from "node:path";

const studio = resolve(process.argv[2] ?? "../../beancount-js-studio");
const run = (command, args, options = {}) =>
  execFileSync(command, args, { cwd: studio, encoding: "utf8", ...options });
const file = (path) => JSON.parse(readFileSync(path, "utf8"));
const colocated = readdirSync(studio).includes(".jj");
if (
  colocated
    ? run("jj", ["diff", "--summary"]).trim()
    : run("git", ["status", "--porcelain"]).trim()
) {
  throw new Error("Pack a clean, committed Studio checkout.");
}
const revision = colocated
  ? run("jj", ["log", "-r", "@-", "--no-graph", "-T", "commit_id"]).trim()
  : run("git", ["rev-parse", "HEAD"]).trim();
const packages = new Map(
  readdirSync(join(studio, "packages"), { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map(({ name }) => {
      const directory = join(studio, "packages", name);
      const manifest = file(join(directory, "package.json"));
      return [manifest.name, { directory, manifest }];
    }),
);

const closure = new Map();
function visit(name) {
  if (closure.has(name)) return;
  const item = packages.get(name);
  if (!item) throw new Error(`Missing Studio workspace package ${name}`);
  closure.set(name, item);
  for (const [dependency, range] of Object.entries({
    ...item.manifest.dependencies,
    ...item.manifest.optionalDependencies,
    ...item.manifest.peerDependencies,
  })) {
    if (range.startsWith("workspace:")) visit(dependency);
  }
}

visit("@beancount-js/ui");
run("pnpm", ["--filter", "@beancount-js/ui", "prepare:dependencies"], {
  stdio: "inherit",
});
const archiveRoot = resolve(".local/archives");
mkdirSync(archiveRoot, { recursive: true });
const output = mkdtempSync(join(archiveRoot, `${revision.slice(0, 12)}-`));
const packagesPacked = [...closure].map(([name, { directory, manifest }]) => {
  const path = `${name.replace(/^@/, "").replace("/", "-")}-${manifest.version}.tgz`;
  const target = join(output, path);
  run("pnpm", ["pack", "--out", target, "--json"], { cwd: directory });
  const packed = JSON.parse(
    run("tar", ["-xOf", target, "package/package.json"]),
  );
  if (packed.name !== name || packed.version !== manifest.version) {
    throw new Error(`Unexpected archive identity: ${path}`);
  }
  const sha256 = createHash("sha256")
    .update(readFileSync(target))
    .digest("hex");
  return { name, version: packed.version, path, sha256 };
});

const receipt = join(output, "archives.json");
writeFileSync(
  receipt,
  JSON.stringify({ revision, packages: packagesPacked }, null, 2) + "\n",
);
console.log(receipt);
