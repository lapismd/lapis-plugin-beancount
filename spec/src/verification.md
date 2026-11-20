# Verification

| ID | Status | Evidence |
| --- | --- | --- |
| LN-BEAN-001 | Implemented | The package and manifest agree on identity, and the manifest defaults to disabled. |
| LN-BEAN-002 | Implemented | Browser stories exercise Studio routes through the default left sidebar, reopen Studio after closing it, and switch from a source tab back to Studio while retaining the file tab. |
| LN-BEAN-003 | Implemented | Browser stories verify the syntax tree, visible posting ruler, and inline account replacement in both Lapis editors. They also exercise keyboard save, refreshed totals, reopened source, and preservation of a draft on a stale revision. |
| LN-BEAN-004 | Implemented | Four Chromium stories cover the fresh in-memory fixture, desktop light mode, a compact dark viewport, and axe checks. Edit and reopen and Compact dark workspace check the full-viewport Canvas layout. Human visual review is pending. |
| LN-BEAN-005 | Implemented | The isolated native runner installed thirteen checked pnpm archives from Studio revision `fb06e6aa75da`. The build verified fifteen shared browser dependencies and excluded Studio server modules. |
| LN-BEAN-006 | Planned | Production activation follows Storybook qualification. |
| LN-BEAN-007 | Planned | Desktop and web vault qualification follows production registration. |
| LPB-SPEC-001 | Implemented | `pnpm spec:check` validates the requirement set, evidence, and build. |
| LPB-SPEC-002 | Implemented | The mapped spec-first validator covers product, Storybook, package, and workflow paths. |
| LPB-SPEC-003 | Implemented | Spec-validator checks metadata-only mirrors and navigation order. |
| LPB-SPEC-004 | Planned | The prepared CI, Pages, and registry-readiness workflows pass actionlint. Hosted activation awaits distribution clearance. |
