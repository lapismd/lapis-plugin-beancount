import { expect, test } from "vitest";
import { readFile } from "node:fs/promises";
import { ensureGitHubRelease } from "./github-release.mjs";

async function fixture({ absent = false, tagSha = "a".repeat(40), ancestry = "ahead",
  conclusion = "success", status = 200, packageVersion } = {}) {
  const pkg = JSON.parse(await readFile("package.json", "utf8"));
  const manifest = JSON.parse(await readFile("manifest.json", "utf8"));
  const metadata = JSON.parse(await readFile("registry.json", "utf8"));
  const calls = [], writes = [];
  const fetchImpl = async (url, options) => {
    calls.push(url);
    expect(options.headers.Authorization).toBe("Bearer fixture-token");
    if (options.method === "POST") {
      writes.push(JSON.parse(options.body)); return Response.json({ id: 1 });
    }
    if (status !== 200) return new Response("denied", { status });
    if (url.includes("/releases/tags/")) return absent
      ? new Response("absent", { status: 404 })
      : Response.json({ tag_name: `v${pkg.version}`, draft: false, prerelease: false });
    if (url.includes("/git/ref/")) return tagSha
      ? Response.json({ object: { type: "commit", sha: tagSha } })
      : new Response("absent", { status: 404 });
    if (url.includes("/compare/")) return Response.json({ status: ancestry });
    if (url.includes("/check-runs")) return Response.json({ check_runs: [{ id: 1,
      name: "Validation lanes", app: { slug: "github-actions" }, conclusion }] });
    const name = url.split("/contents/")[1]?.split("?")[0];
    const files = { "package.json": { ...pkg, version: packageVersion ?? pkg.version },
      "manifest.json": manifest, "registry.json": metadata };
    if (!Object.hasOwn(files, name)) throw Error(`Unexpected URL ${url}`);
    return Response.json({ content: Buffer.from(JSON.stringify(files[name])).toString("base64") });
  };
  return { input: { repository: "lapismd/lapis-plugin-beancount", version: pkg.version,
    sourceCommit: "b".repeat(40), token: "fixture-token", fetchImpl }, writes, calls };
}

test("a later main rerun preserves the original qualified release without writes", async () => {
  const f = await fixture();
  expect(await ensureGitHubRelease(f.input)).toMatchObject({ status: "already-published", sourceCommit: "a".repeat(40) });
  expect(f.writes).toEqual([]);
  expect(f.calls.some(url => url.includes("/check-runs"))).toBe(true);
});
test.each([{ ancestry: "diverged" }, { conclusion: "failure" }, { packageVersion: "999.0.0" }, { status: 403 }])(
  "reruns reject invalid original release evidence %j", async options => {
    const f = await fixture(options);
    await expect(ensureGitHubRelease(f.input)).rejects.toThrow();
    expect(f.writes).toEqual([]);
  });
test.each([null, "b".repeat(40)])("new releases target the exact publication source (tag %s)", async tagSha => {
  const f = await fixture({ absent: true, tagSha });
  expect(await ensureGitHubRelease(f.input)).toMatchObject({ status: "created" });
  expect(f.writes).toEqual([{ tag_name: `v${f.input.version}`, target_commitish: f.input.sourceCommit,
    name: `v${f.input.version}`, generate_release_notes: true, draft: false, prerelease: false }]);
});
test("new releases reject a pre-existing tag at another source", async () => {
  const f = await fixture({ absent: true });
  await expect(ensureGitHubRelease(f.input)).rejects.toThrow("Existing tag differs");
  expect(f.writes).toEqual([]);
});
