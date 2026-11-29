import { execFileSync } from "node:child_process";
import { readFile, writeFile } from "node:fs/promises";
import { join } from "node:path";
import { pathToFileURL } from "node:url";

export function updateReleaseVersion(text, version) {
  const marker = /Release package and runtime manifest version: `\d+\.\d+\.\d+`\./;
  if (!marker.test(text)) {
    throw Error("Canonical release version declaration missing");
  }
  return text.replace(
    marker,
    `Release package and runtime manifest version: \`${version}\`.`,
  );
}

export async function versionPackage(root = process.cwd()) {
  execFileSync("pnpm", ["exec", "changeset", "version"], {
    cwd: root,
    stdio: "inherit",
  });
  const pkg = JSON.parse(await readFile(join(root, "package.json"), "utf8"));
  const manifestPath = join(root, "manifest.json");
  const manifest = JSON.parse(await readFile(manifestPath, "utf8"));
  manifest.version = pkg.version;
  await writeFile(manifestPath, `${JSON.stringify(manifest, null, 2)}\n`);
  const specPath = join(root, "spec/src/spec-governance.md");
  await writeFile(
    specPath,
    updateReleaseVersion(await readFile(specPath, "utf8"), pkg.version),
  );
  execFileSync("pnpm", ["install", "--lockfile-only", "--ignore-pnpmfile"], {
    cwd: root,
    stdio: "inherit",
  });
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(process.argv[1]).href
) {
  versionPackage().catch((error) => {
    console.error(error.message);
    process.exitCode = 1;
  });
}
