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

describe("vault includes", () => {
  const entry = "finance/main.beancount";
  const nested = "finance/cards/credit.bean";
  const common = "finance/accounts.ledger";
  const project = { ...fixtureProject, entryFile: entry };

  function includedFixture() {
    const files = new Map([
      [entry, `include "cards/credit.bean"
include "accounts.ledger"
include "cards/credit.bean"
include "missing.beancount"
include "../../outside.beancount"
include "../.lapis/internal.beancount"
include "*.beancount"
`],
      [nested, 'include "../accounts.ledger"\n'],
      [common, 'include "main.beancount"\n'],
      ["finance/unrelated.beancount", "; unrelated\n"],
    ]);
    const reads: string[] = [];
    const vault = {
      getFileByPath: (path: string) => (files.has(path) ? { path } : null),
      read: async ({ path }: { path: string }) => {
        reads.push(path);
        return files.get(path)!;
      },
      process: async (
        { path }: { path: string },
        update: (current: string) => string,
      ) => {
        const updated = update(files.get(path)!);
        files.set(path, updated);
        return updated;
      },
    };
    const source = createFixtureSource(
      vault as Parameters<typeof createFixtureSource>[0],
      project,
    );
    return { source, files, reads };
  }

  it("reads nested and cyclic includes once and reports unavailable references", async () => {
    const { source, reads } = includedFixture();
    const snapshot = await source.loadProject(project.id);
    expect(snapshot.ledgerFiles.map(({ path }) => path)).toEqual([entry, nested, common]);
    expect(reads).toEqual([entry, nested, common]);
    expect(snapshot.issues.map(({ kind, referencedPath }) => [kind, referencedPath])).toEqual([
      ["outside-root", "../../outside.beancount"],
      ["outside-root", "../.lapis/internal.beancount"],
      ["invalid-reference", "*.beancount"],
      ["missing-include", "missing.beancount"],
    ]);
  });

  it("only saves discovered files and compares their live revision", async () => {
    const { source, files } = includedFixture();
    const revision = files.get(nested);
    const updated = await source.saveFile(project.id, nested, "; updated\n", revision);
    expect(updated.revisions.find(({ path }) => path === nested)?.revision).toBe("; updated\n");
    await expect(source.saveFile(project.id, nested, "; stale\n", revision)).rejects.toThrow("ledger changed");
    await expect(source.saveFile(project.id, "finance/unrelated.beancount", "", "; unrelated\n")).rejects.toThrow("unavailable");
    expect(files.get(nested)).toBe("; updated\n");
  });
});

describe("vault ledger documents", () => {
  it("loads only referenced documents from the ledger directory", async () => {
    const entry = "finance/main.beancount";
    const documentPath = "finance/receipts/coffee.txt";
    const project = { ...fixtureProject, entryFile: entry };
    const ledger = `2026-01-01 document Expenses:Groceries "receipts/coffee.txt"
2026-01-01 document Expenses:Groceries "../.env"
2026-01-01 document Expenses:Groceries "../../outside.txt"
2026-01-01 document Expenses:Groceries "receipts/missing.txt"
`;
    const bytes = new TextEncoder().encode("Receipt total: 3 GBP");
    const files = new Set([entry, documentPath, ".env", "finance/unrelated.txt"]);
    const vault = {
      getFileByPath: (path: string) => files.has(path)
        ? { path, extension: "txt", stat: { mtime: 0, size: bytes.length } }
        : null,
      read: async () => ledger,
      readBinary: async () => bytes.buffer,
    };
    const source = createFixtureSource(
      vault as unknown as Parameters<typeof createFixtureSource>[0],
      project,
    );
    const snapshot = await source.loadProject(project.id);
    expect(snapshot.resources).toEqual([{
      path: documentPath,
      mimeType: "text/plain",
      size: bytes.length,
      updatedAt: new Date(0).toISOString(),
    }]);
    expect(snapshot.issues.map(({ kind }) => kind)).toEqual([
      "outside-root", "outside-root", "missing-resource",
    ]);
    const receipt = await source.resourceUrl(project.id, documentPath);
    try {
      expect(receipt.text).toBe("Receipt total: 3 GBP");
      expect(await (await fetch(receipt.url)).text()).toBe("Receipt total: 3 GBP");
    } finally {
      receipt.revoke();
    }
    await expect(source.resourceUrl(project.id, ".env")).rejects.toThrow("unavailable");
    await expect(source.resourceUrl(project.id, "finance/unrelated.txt")).rejects.toThrow("unavailable");
  });
});
