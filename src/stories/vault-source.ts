import { createVaultLedgerSource } from "../lib/vault-ledger";
import { fixtureDate, ledgerPath } from "./ledger-fixture";

export const fixtureProject = {
  version: 1,
  id: "beancount-preview",
  name: "Household ledger",
  entryFile: ledgerPath,
  createdAt: fixtureDate,
  updatedAt: fixtureDate,
} as const;

export function createFixtureSource(
  vault: Parameters<typeof createVaultLedgerSource>[0],
  project: Parameters<typeof createVaultLedgerSource>[1] = fixtureProject,
) {
  return createVaultLedgerSource(vault, project);
}
