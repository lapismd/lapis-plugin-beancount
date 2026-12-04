---
name: lapis-beancount
description: Inspect a Lapis Beancount ledger and explain balances, transactions, and period reports.
---

# Lapis Beancount

Identify the configured ledger project in the current vault before reporting
figures. The ledger entry and its includes define the accounting source.

- For balances, specify the account and as-of date. Keep commodities separate
  unless the user requests conversion and an applicable price exists.
- For transaction and income or expense questions, state the time window and
  filters. Cite source entries where available. Distinguish account balances
  from period movement.
- Use Studio's query view or a discovered ledger query command for BQL.
  Start with a bounded result and check ledger diagnostics before relying on it.
- Treat imported bank records as pending until they appear in the ledger.
  Use the Studio review workflow for proposed changes.

Use live help or MCP discovery to see which operations the selected vault
supports. Ledger reporting requires no bank credentials.
