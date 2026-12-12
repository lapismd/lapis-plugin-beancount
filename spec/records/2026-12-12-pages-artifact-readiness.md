# Pages artifact handoff

The original exact main run48905078011 failed after upload16586586153
because deploy-pages listed zero artifacts. Attempt2 uploaded16586896821
and then rejected two artifacts named github-pages. Both failures are retained
in /tmp/lapis-ci-audit-20261211/beancount-pages-\*-failed.log.

LPB-SPEC-004 now scopes artifact names to the workflow attempt and waits for
an unambiguous, unexpired artifact bound to that exact run and source. Polling
stops after15 attempts; API errors fail immediately. Unit cases cover delayed
visibility, retained earlier attempts, ambiguity, expiry, run/source mismatch,
exhaustion and API failures. Source CI and a new main Pages run remain required.

This workflow-only repair does not rebuild or republish Beancount0.2.1.
