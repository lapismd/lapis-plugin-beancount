import { expect, it } from "vitest";
import { run } from "./operation-provider";

it("reports saved include references without resolving files or changing the ledger", () => {
  expect(
    run({
      source: {
        path: "Finance/main.beancount",
        version: "written-revision",
        text: 'include "other.beancount"\n2026-01-01 open Assets:Cash GBP\n',
      },
    }),
  ).toMatchObject({
    path: "Finance/main.beancount",
    revision: "written-revision",
    directive_count: 2,
    includes: ["other.beancount"],
    diagnostics: [],
  });
});
