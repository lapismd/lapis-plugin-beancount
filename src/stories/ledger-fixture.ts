export const ledgerPath = "household.beancount";
export const fixtureDate = "2026-06-01T12:00:00.000Z";

export const openingLedger = `option "title" "Household ledger"
option "operating_currency" "GBP"

2026-01-01 open Assets:Current GBP
2026-01-01 open Income:Salary GBP
2026-01-01 open Expenses:Groceries GBP

2026-05-01 * "Salary"
  Assets:Current    1000 GBP
  Income:Salary    -1000 GBP

2026-05-03 * "Groceries"
  Expenses:Groceries  50 GBP
  Assets:Current     -50 GBP
`;

export const receiptPath = "receipts/coffee.txt";
export const receiptText = "Receipt total: 3 GBP";
