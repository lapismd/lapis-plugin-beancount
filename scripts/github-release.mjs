import { execFileSync } from "node:child_process";
import { readFile } from "node:fs/promises";
import { pathToFileURL } from "node:url";
import { resolveRegistrySource } from "./registry-resolve.mjs";

export async function ensureGitHubRelease({
  repository, version, sourceCommit, token, fetchImpl = fetch,
}) {
  if (repository !== "lapismd/lapis-plugin-beancount" ||
      !/^\d+\.\d+\.\d+$/.test(version) || !/^[a-f0-9]{40}$/.test(sourceCommit))
    throw Error("Invalid stable release identity");
  const tag = `v${version}`;
  const api = async (path, options = {}) => {
    const response = await fetchImpl(`https://api.github.com/repos/${repository}${path}`, {
      redirect: "error", method: options.body ? "POST" : "GET",
      headers: { Authorization: `Bearer ${token}`, Accept: "application/vnd.github+json",
        "Content-Type": "application/json" },
      ...(options.body ? { body: JSON.stringify(options.body) } : {}),
    });
    if (options.allowMissing && response.status === 404) return null;
    if (!response.ok) throw Error(`GitHub release request failed: ${response.status}`);
    return response.json();
  };
  const release = await api(`/releases/tags/${tag}`, { allowMissing: true });
  if (release) {
    // A version is immutable. Later CI reruns validate its original qualified
    // source rather than moving its tag to the newer maintenance commit.
    const original = await resolveRegistrySource({ repository, tag, token, fetchImpl });
    return { status: "already-published", tag, sourceCommit: original.commit };
  }
  let object = (await api(`/git/ref/tags/${tag}`, { allowMissing: true }))?.object;
  for (let depth = 0; object?.type === "tag" && depth < 8; depth++)
    object = (await api(`/git/tags/${object.sha}`)).object;
  if (object && (object.type !== "commit" || object.sha !== sourceCommit))
    throw Error("Existing tag differs from the exact publication source");
  await api("/releases", { body: { tag_name: tag, target_commitish: sourceCommit,
    name: tag, generate_release_notes: true, draft: false, prerelease: false } });
  return { status: "created", tag, sourceCommit };
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) {
  const { version } = JSON.parse(await readFile("package.json", "utf8"));
  console.log(await ensureGitHubRelease({ repository: process.env.GITHUB_REPOSITORY,
    version, sourceCommit: execFileSync("git", ["rev-parse", "HEAD"], { encoding: "utf8" }).trim(), token: process.env.GH_TOKEN }));
}
