import { execFileSync } from "node:child_process";
import { createHash } from "node:crypto";
import { copyFileSync, mkdirSync, readFileSync, writeFileSync } from "node:fs";
import { basename, dirname, join, resolve } from "node:path";

// Only invoke inside the isolated install projection.
if (process.env.BEANCOUNT_PREVIEW_WORKER !== "1") {
  throw new Error("Use the preview runner to install Studio archives.");
}
const receipt = resolve(process.argv[2]);
const { packages, revision } = JSON.parse(readFileSync(receipt, "utf8"));
if (!/^[a-f0-9]{40}$/.test(revision) || !Array.isArray(packages)) {
  throw new Error("Invalid Studio archive receipt.");
}

const studioImports = [
  "@beancount-js/ui",
  "@beancount-js/parser",
  "@beancount-js/codemirror-lang-beancount",
];
const archives = new Map();
const packedManifests = [];
mkdirSync(".local/studio", { recursive: true });
for (const { name, version, path, sha256 } of packages) {
  if (
    !/^@beancount-js\/[a-z][a-z0-9-]*$/.test(name) ||
    archives.has(name) ||
    basename(path) !== path ||
    !path.endsWith(".tgz") ||
    !/^[a-f0-9]{64}$/.test(sha256)
  ) {
    throw new Error(`Invalid Studio archive: ${name}`);
  }
  const source = join(dirname(receipt), path);
  const archive = join(".local/studio", path);
  copyFileSync(source, archive);
  if (
    createHash("sha256").update(readFileSync(archive)).digest("hex") !== sha256
  ) {
    throw new Error(`Archive checksum mismatch: ${name}`);
  }
  const manifest = JSON.parse(
    execFileSync("tar", ["-xOf", archive, "package/package.json"]),
  );
  if (manifest.name !== name || manifest.version !== version) {
    throw new Error(`Archive package identity mismatch: ${name}`);
  }
  if (name === "@beancount-js/beancount") {
    for (const file of ["LICENSE", "NOTICE.md"])
      execFileSync("tar", ["-xOf", archive, `package/${file}`]);
  }
  archives.set(name, `file:./${archive}`);
  packedManifests.push(manifest);
}

for (const manifest of packedManifests) {
  for (const [name, range] of Object.entries({
    ...manifest.dependencies,
    ...manifest.optionalDependencies,
    ...manifest.peerDependencies,
  })) {
    if (
      name.startsWith("@beancount-js/") &&
      (!archives.has(name) || range.startsWith("workspace:"))
    ) {
      throw new Error(
        `Unresolved Studio archive dependency ${manifest.name} → ${name}`,
      );
    }
  }
}

const originalManifest = readFileSync("package.json", "utf8");
const originalLock = readFileSync("pnpm-lock.yaml", "utf8");
const manifest = JSON.parse(originalManifest);
for (const name of studioImports) {
  const archive = archives.get(name);
  if (!archive) throw new Error(`Missing archive for ${name}`);
  manifest.devDependencies[name] = archive;
}
writeFileSync("package.json", JSON.stringify(manifest, null, 2) + "\n");
const workspace = readFileSync("pnpm-workspace.yaml", "utf8");
const entries = [...archives].map(([name, value]) => `  "${name}": "${value}"`);
if (!workspace.includes("\noverrides:\n"))
  throw new Error("Missing pnpm overrides");
writeFileSync(
  "pnpm-workspace.yaml",
  workspace.replace("\noverrides:\n", `\noverrides:\n${entries.join("\n")}\n`),
);
copyFileSync(receipt, ".local/studio/archives.json");
try {
  execFileSync(
    "pnpm",
    [
      "install",
      "--no-frozen-lockfile",
      "--strict-peer-dependencies",
      "--ignore-pnpmfile",
    ],
    {
      stdio: "inherit",
    },
  );
  copyFileSync("pnpm-lock.yaml", ".local/studio/installed-lock.yaml");
} finally {
  writeFileSync("package.json", originalManifest);
  writeFileSync("pnpm-workspace.yaml", workspace);
  writeFileSync("pnpm-lock.yaml", originalLock);
}
