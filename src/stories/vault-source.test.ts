import { describe, expect, it } from "vitest";
import { ledgerPath, openingLedger } from "./ledger-fixture";
import { createFixtureSource, fixtureProject } from "./vault-source";

function fixture() {
  let text = openingLedger;
  const vault = {
    getFileByPath: (path: string) => (path === ledgerPath ? { path } : null),
    read: async () => text,
    process: async (_file: unknown, update: (current: string) => string) => {
      text = update(text);
      return text;
    },
  };
  return createFixtureSource(
    vault as Parameters<typeof createFixtureSource>[0],
  );
}

describe("story vault source", () => {
  it("preserves external writes when a revision is stale", async () => {
    const source = fixture();
    const { id } = fixtureProject;
    const initial = await source.loadProject(id);
    const revision = initial.revisions[0].revision;
    const next = await source.saveFile(id, ledgerPath, "updated", revision);
    expect(next.revisions[0].revision).toBe("updated");
    await expect(
      source.saveFile(id, ledgerPath, "stale", revision),
    ).rejects.toThrow("ledger changed");
    expect((await source.loadProject(id)).ledgerFiles[0].contents).toBe(
      "updated",
    );
    expect((await fixture().loadProject(id)).ledgerFiles[0].contents).toBe(
      openingLedger,
    );
  });

  it("rejects writes outside the fixture file and honours cancellation", async () => {
    const source = fixture();
    await expect(
      source.saveFile(
        fixtureProject.id,
        "outside.beancount",
        "x",
        openingLedger,
      ),
    ).rejects.toThrow("unavailable");
    await expect(
      source.loadProject(fixtureProject.id, AbortSignal.abort()),
    ).rejects.toThrow();
  });
});
