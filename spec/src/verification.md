# Verification

| ID | Status | Evidence |
| --- | --- | --- |
| LN-BEAN-001 | Implemented | The package and manifest agree on identity, and the manifest defaults to disabled. |
| LN-BEAN-002 | Implemented | Browser stories check the transparent sidebar and centered Settings with hover feedback beside the modes or Back and row-wide Review hover, navigate Studio routes, reopen Studio, and switch tabs while retaining the file view. |
| LN-BEAN-003 | Implemented | Browser stories click the account pencil directly and check picker hit testing and source replacement in both editors. They verify the filename in shell history, working Format and Go to line actions before the icon-only toolbar Save, refreshed totals, reopened source, and preservation of a draft on a stale revision. |
| LN-BEAN-004 | Implemented | Five Chromium stories cover the fresh in-memory fixture, desktop light mode, a compact dark viewport, and axe checks. Edit and reopen and Compact dark workspace check the full-viewport Canvas layout. Human visual review is pending. |
| LN-BEAN-005 | Implemented | The isolated native runner installed thirteen checked pnpm archives from Studio revision `62ead631240b`. The build verified fifteen shared browser dependencies and excluded Studio server modules. Live development verifies a working-copy edit reaches the running Vite preview. |
| LN-BEAN-006 | Planned | The packaged plugin registers the full Studio shell, left sidebar, file association, command and ribbon. The real-App Storybook uses that registration. The vault-backed project registry is covered by unit tests for explicit selection, persistence and restoration. Installed Desktop and web activation is pending. |
| LN-BEAN-007 | Planned | The vault loader unit cases cover nested, missing, duplicate, and cyclic includes, out-of-vault paths, revision checks on included files, and document resolution and resource access confined to the ledger project. Storybook exercises the same loader and opens the selected ledger’s text receipt from the fixture vault. The revision-conflict story exercises an external vault edit against clean and dirty editor drafts. Desktop and web qualification follows production registration. |
| LN-BEAN-008 | Implemented | The Bank Sync browser story loads both bundled bank marks, checks full-width masking, the pencil-in-a-square icon, grouped draft visibility controls, and flush button alignment in both states, and cancels and rotates a key in its stable Lapis slot. The same story verifies the Review transaction surface, synchronizes fixture connections, opens their import history, and confirms an accepted import ID in the Lapis fixture vault. |
| LN-BEAN-009 | Planned | The pinned Lapis API exposes an in-memory SecretStorage and a language-service registry. A persistent host binding and recovery qualification are pending. |
| LPB-SPEC-001 | Implemented | `pnpm spec:check` validates the requirement set, evidence, and build. |
| LPB-SPEC-002 | Implemented | The mapped spec-first validator covers product, Storybook, package, and workflow paths. |
| LPB-SPEC-003 | Implemented | Spec-validator checks metadata-only mirrors and navigation order. |
| LPB-SPEC-004 | Planned | The prepared CI, Pages, and registry-readiness workflows pass actionlint. Hosted activation awaits distribution clearance. |
