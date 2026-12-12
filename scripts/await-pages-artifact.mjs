import { execFileSync } from "node:child_process";
import { pathToFileURL } from "node:url";
import { resolve } from "node:path";
import { setTimeout } from "node:timers/promises";

export async function awaitPagesArtifact({
  name,
  runId,
  sha,
  list,
  wait = () => setTimeout(2000),
  attempts = 15,
}) {
  if (
    !/^github-pages-\d+$/.test(name) ||
    !/^\d+$/.test(String(runId)) ||
    !/^[a-f0-9]{40}$/.test(sha)
  )
    throw Error("Exact Pages artifact identity required");
  for (let attempt = 0; attempt < attempts; attempt++) {
    const artifacts = (await list()).artifacts.filter((a) => a.name === name);
    if (artifacts.length > 1) throw Error("Ambiguous Pages artifact");
    if (artifacts.length === 1) {
      const artifact = artifacts[0];
      if (
        artifact.expired ||
        String(artifact.workflow_run?.id) !== String(runId) ||
        artifact.workflow_run?.head_sha !== sha
      )
        throw Error("Pages artifact source mismatch");
      return artifact.id;
    }
    if (attempt + 1 < attempts) await wait();
  }
  throw Error(
    "Pages artifact did not become visible within the readiness budget",
  );
}

if (
  process.argv[1] &&
  import.meta.url === pathToFileURL(resolve(process.argv[1])).href
) {
  const {
    GITHUB_REPOSITORY: repo,
    GITHUB_RUN_ID: runId,
    GITHUB_SHA: sha,
    PAGES_ARTIFACT_NAME: name,
  } = process.env;
  if (repo !== "lapismd/lapis-plugin-beancount")
    throw Error("Canonical repository required");
  const id = await awaitPagesArtifact({
    name,
    runId,
    sha,
    list: () =>
      JSON.parse(
        execFileSync(
          "gh",
          ["api", `repos/${repo}/actions/runs/${runId}/artifacts?per_page=100`],
          { encoding: "utf8" },
        ),
      ),
  });
  console.log(
    `Pages artifact ${id} is visible for the exact deployment source`,
  );
}
