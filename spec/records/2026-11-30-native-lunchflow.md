# Native Lunch Flow algorithm module

The module bundles released `@beancount-js/connector-lunchflow@0.1.0`,
`@beancount-js/beangulp@0.1.0` and parser identity functions with Luxon UTC
calculation and pure URL parsing. It reuses discovery, fetch, normalization,
lookback, checkpoint and import identity algorithms. The only IO port is a
native broker request using an opaque `api-key` slot. The module receives no
credential value and accepts no endpoint or credential override.

Omarchy Docker source `a3d80c50` passes five focused provider cases, all 46 unit
cases, type checking with zero errors/warnings, package/native module build,
canonical specification checks, eight Storybook interaction/accessibility cases
and the cold static catalog build. The built bundle also passes all three Rust
acceptance cases in the actual QuickJS engine at Server `e3b85dfe`: discovery,
posted/pending/invalid transaction normalization, stable account-scoped import
identities, checkpoint calculation, denied actions and failed provider requests.

Logs are retained in `.local/native-provider-final-scope.log` and Server's
`.local/bank-native-final-acceptance.log`. Earlier retained attempts record the
initial missing implementation, missing browser provisioning, the static build's
default 2 GiB Node heap, license filename differences, and the corrected
account-scoped expectation. The successful worker uses the package's exact
Chromium revision and a 6 GiB Node heap; no product assertion changed.

The package and installed archive carry the self-contained module and supplied
upstream license/notice files. CI rebuilds and exercises it against an exact
public native-engine source. This qualifies the algorithm artifact, not native
service admission, durable sync integration, reviewed ledger writes, background
scheduling, installed-host acceptance, live-bank credentials or other providers.
