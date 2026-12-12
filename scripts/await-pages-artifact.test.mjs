import { test } from "vitest";
import assert from "node:assert/strict";
import { awaitPagesArtifact } from "./await-pages-artifact.mjs";

const identity = { name: "github-pages-2", runId: "123", sha: "a".repeat(40) };
const artifact = {
  id: 42,
  name: identity.name,
  expired: false,
  workflow_run: { id: 123, head_sha: identity.sha },
};

test("waits for visibility and selects this attempt rather than retained earlier uploads", async () => {
  let calls = 0,
    waits = 0;
  const old = { ...artifact, id: 41, name: "github-pages-1" };
  const id = await awaitPagesArtifact({
    ...identity,
    list: () => ({ artifacts: ++calls === 1 ? [old] : [old, artifact] }),
    wait: () => {
      waits++;
    },
  });
  assert.equal(id, 42);
  assert.equal(calls, 2);
  assert.equal(waits, 1);
});

test("rejects ambiguous, expired, foreign-run and foreign-source artifacts", async () => {
  for (const artifacts of [
    [artifact, artifact],
    [{ ...artifact, expired: true }],
    [{ ...artifact, workflow_run: { id: 456, head_sha: identity.sha } }],
    [{ ...artifact, workflow_run: { id: 123, head_sha: "b".repeat(40) } }],
  ]) {
    await assert.rejects(
      awaitPagesArtifact({ ...identity, list: () => ({ artifacts }) }),
    );
  }
});

test("stops at the readiness budget and propagates API errors", async () => {
  let calls = 0,
    waits = 0;
  await assert.rejects(
    awaitPagesArtifact({
      ...identity,
      attempts: 3,
      list: () => {
        calls++;
        return { artifacts: [] };
      },
      wait: () => {
        waits++;
      },
    }),
    /readiness budget/,
  );
  assert.equal(calls, 3);
  assert.equal(waits, 2);
  await assert.rejects(
    awaitPagesArtifact({
      ...identity,
      list: () => {
        throw Error("API unavailable");
      },
    }),
    /API unavailable/,
  );
});
