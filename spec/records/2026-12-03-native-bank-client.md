# Native bank client

The typed internal client fixes the service identity and version, binds each call
to an explicitly selected vault ledger project and delegates all bank IO and
custody to the host. It never retries an uncertain native effect. Snapshot
collection returns only a complete version-bound result; torn versions, duplicate
rows, invalid cursors and incomplete results fail before publication.

The manifest uses optional services and secrets declarations so a host without
banking can still activate the local ledger plugin. The plugin consumes the
published API 0.6.22 through its normal manifest, peer and frozen registry lock;
its deduplication override selects the same public release.

Eleven exact client cases pass on Omarchy. They exercise scoped native calls,
write-only credential updates/removal, discovery, sync, bounded complete paging,
torn/repeated/incomplete results, uncertain errors without replay and lazy
capability access. These client cases do not qualify Studio routing, scheduling,
reviewed ledger imports or live banks. Full source/package/catalog qualification
is pending on this slice.

The first wide run passed check, 57 unit cases, package and native builds, then
stopped at one specification diagnostic: this repository admits Implemented or
Planned, rather than Partial. The adapter is implemented; its verification row
now uses that supported status while retaining every integration gap.
