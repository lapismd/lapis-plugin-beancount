# Verification

| ID | Status | Evidence |
| --- | --- | --- |
| LN-BEAN-001 | Implemented | The package and manifest agree on identity, and the manifest defaults to disabled. |
| LN-BEAN-002 | Implemented | Edit and reopen mounts the real Studio dashboard in the public WorkspaceShell and closes and reopens the Lapis tab. |
| LN-BEAN-003 | Implemented | Browser tests verify the host’s CodeMirror syntax tree, keyboard save, refreshed totals, reopened source, and preservation of a draft on a stale revision. |
| LN-BEAN-004 | Implemented | Three Chromium stories cover the fresh in-memory fixture, desktop light mode, a compact dark viewport, and axe checks. Human visual review is pending. |
| LN-BEAN-005 | Implemented | The isolated native runner installed thirteen checked pnpm archives from Studio revision `0a0b7c154659`. The build verified fourteen shared browser dependencies and excluded Studio server modules. |
| LN-BEAN-006 | Planned | Production activation follows Storybook qualification. |
| LN-BEAN-007 | Planned | Desktop and web vault qualification follows production registration. |
| LPB-SPEC-001 | Implemented | `pnpm spec:check` validates the requirement set, evidence, and build. |
| LPB-SPEC-002 | Implemented | The mapped spec-first validator covers product, Storybook, package, and workflow paths. |
| LPB-SPEC-003 | Implemented | Spec-validator checks metadata-only mirrors and navigation order. |
| LPB-SPEC-004 | Planned | The prepared CI, Pages, and registry-readiness workflows pass actionlint. Hosted activation awaits distribution clearance. |
