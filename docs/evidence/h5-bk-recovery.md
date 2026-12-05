# H5 independent recovery expectations — BK

**Preparation only; no rollback, return, backup or restore has been executed by BK.** Prepared 5 December 2026 on `codex/bk-h5-recovery-evidence`, from updated `main` at `d487c6c8b2993d49007099386d1bad11d3885407`. BK remains a non-author of MR's recovery procedure. The recovery plan in [PR #48](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48) is accepted. The operational release and MR's reviewed/accepted executable runbook are prerequisites; they are not established by this preparation. [Issue #47](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/47) remains open.

## Independent expected H4 fixture data

These expected values are copied from the literal [v0.2.0 Bug fixture](../../server/test/fixtures/h4-v020-bugs.js) and its [SQL fixture](../../server/test/fixtures/h4-v020-bugs.sql). Compare against this record, not values read from the eventual restore target. Store/API camel-case names are shown for Bugs; SQL columns are snake-case.

| Record | Expected literal data |
| --- | --- |
| Schema | `user_version = 1`; H4 table/index/trigger definitions from the SQL fixture; `integrity_check = ok`; zero foreign-key violations. |
| Test case 10 | `Synthetic source case [Core]`; preconditions null; steps JSON value `["open"]`; expected result `Visible form`; severity Major; status ready; created/updated `2020-01-01`. |
| Test case 20 | `Synthetic alternate case [Core]`; preconditions null; steps JSON value `["inspect"]`; expected result `Visible result`; severity Minor; status ready; created/updated `2020-01-01`. |
| Suite 30 | `Synthetic suite`, feature Core, status ready, created/updated `2020-01-01`; suite links `(30,10,0)` and `(30,20,1)`. |
| Run/result | Run 40 belongs to suite 30, status failed, counts pass/fail/skip `0/1/0`, start `2020-01-01`, end null, created by `synthetic tester`. Result 50 belongs to run 40/case 10, result failed, duration and notes null. |
| Bug 1 — linked | `Synthetic linked defect`; description exactly `Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent`; severity Major; status open; case 10; source result 50 / run 40; created and updated `2026-12-03T12:00:00.000Z`. |
| Bug 2 — multiline Unicode | `Multiline Unicode reproduction`; description exactly `Steps: Open 🧪\nPress Résumé\nExpected: Café is shown\nActual: Café is hidden`; severity Major; status open; case 20; source IDs null; created and updated `2026-12-03T12:00:00.000Z`. |
| Bug 3 — raw legacy | `Raw legacy note`; description exactly `Imported QA note.\n  Keep these  spaces and the café text.\nUse the raw editor.`; severity Major; status open; case/source IDs null; created and updated `2026-12-03T12:00:00.000Z`. Preserve both spaces before `Keep`. |
| Bug 4 — ambiguous legacy | `Ambiguous legacy reproduction`; description exactly `Steps: Open the page\nExpected: Example\nExpected: Show the form\nActual: No form`; severity Major; status open; case/source IDs null; created and updated `2026-12-03T12:00:00.000Z`. |
| Sequences | `sqlite_sequence`: test_cases 20; suites 30; test_runs_v2 40; test_run_results 50; bugs 4 before any explicitly recorded H5 fixture additions. |

For rollback/return, after the accepted procedure explicitly creates and registers the synthetic store, record any H5 marker and its identity separately. Expected fixture rows above remain unchanged unless a named application action below is performed. The store must be preflighted as an existing registered, identity-matching, schema-compatible store before writable app/database import. A successful health response alone is not data or artifact identity proof.

## Expected recovery assertions

### A. Application rollback, then return

1. Record EM's actual operational tag object and peeled commit SHA, retained build/source SHA, lock/config/build fingerprints, and MR's accepted runbook SHA. Record the owned environment, store registration/path identity, logical manifest and running listener/PID before switching.
2. Cleanly stop the operational artifact. Before writable initialization, require non-mutating identity/schema preflight of that same existing registered store. Start the fixed compatible H4 artifact `c582623190951bcbbbd5bfab766d6aea89a2f672`; verify the served artifact identity, health and a known Bug GET against the retained store. Expected logical rows remain those listed above plus any separately recorded H5 data; source Bug 1 keeps case 10/result 50/run 40.
3. Stop cleanly, preflight the identical existing store again and return to EM's exact operational artifact. Recheck that artifact identity and same-store known Bug state. Do not infer the result from a fresh smoke database. Compare logical store state before/after if the runbook performs no application write; document any allowed write separately.

Expected negative cases: missing and wrong-identity existing store are denied before writable import. Missing paths remain absent; wrong-store files, registration and companions remain byte-identical. An incompatible schema is denied without migration, seeding or other change. These are future checks only.

### B. Separate fresh-target restoration

1. Before backup, compare the source's full logical data with the literal H4 expectations above and record schema/version, every table's complete expected rows, IDs, `sqlite_sequence`, integrity and FK results. Add only named synthetic H5 rows; record their literal expected values independently. Do not derive expected data from a backup or restored target.
2. Close/quiesce the source writer. Exclusively reserve a new backup destination directory, create the consistent backup and record manifest identity/hash. Retain the original and backup unchanged. A destination that already exists—including an empty directory or one containing only `-wal`, `-shm` or `-journal`—must be denied before a database open and left byte/listing-identical.
3. Exclusively reserve a distinct previously nonexistent restore directory. Verify the backup manifest and compare the restored logical database against the pre-backup expected data above. Record/register its actual store identity. Denied missing, substituted/wrong identity, incompatible schema, invalid manifest, link escape and occupied-target cases must preserve before/after directory listings and every owned sentinel digest.
4. Preflight the existing restored store before writable app import. Start the exact operational artifact there and update Bug 1 with a complete allowed payload: retain title, exact description, severity Major and `testCaseId: 10`; change status open -> in-progress. Expect Bug 1's ID, source result/run, case and created timestamp to remain unchanged; `updatedAt` must be a valid accepted timestamp but need not equal a predicted clock. Expect Bugs 2–4 and all case/suite/run/result rows unchanged. Compare returned/read-back and closed logical state against the expected manifest plus this one explicit Bug 1 transition. Confirm the original source and backup/manifest digests are unchanged after the operation.
5. Acknowledge shutdown and close all handles before inspecting or cleaning only paths owned by this named environment. Retain the exact commands, outputs, exits, manifest, hashes and source/tested SHAs for the eventual result.

## Review of MK PR #50

Reviewed actual PR head `651a9168b0c87d76633df64a77acbfdd97a0d54f`. Static checks: compared `scripts/verify-h5-acceptance.mjs`, its evidence and recorded outputs with the accepted H5 plan and the literal H4 fixtures; checked the command/exit and environment captures; inspected the commit's GitHub Actions **Baseline checks** run `47553848706`, completed successfully. I did not rerun the acceptance/recovery harness because it performs the assessed fresh backup/restore work before the release/runbook prerequisites are met.

Finding sent to MK: the script sets `before = await inspectStore({ root, store })`, then uses `before.logical` as the expected database for rejection and restore comparisons. It asserts the new Bug 6 literally, but it does not independently assert that the initial full database (H4 cases 10/20, suite 30, run 40, result 50, Bugs 1–4, schema/sequence/integrity/FKs) matches the literal fixture before backup. As written, it proves consistency of the observed source snapshot through backup/restore and unchanged state around rejected writes, but could accept a source fixture that was already wrong. Requested an independent literal H4-plus-named-H5 manifest assertion before backup, with restored state compared to that assertion. [Request-changes review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/50#pullrequestreview-6205216518), reviewed SHA `651a9168b0c87d76633df64a77acbfdd97a0d54f`.

## Pending work and limits

No operational recovery output, real incident or actual limitation response is claimed here. The H4-derived manifest and review are preparation; they do not complete rollback/return or restoration. The H5 plan's prospective H6 idea is release-identity diagnostics because current health reports only `ok`; reassess it against actual execution rather than reporting it as an observed incident. Keep release readiness, tag and recovery results pending until EM publishes the actual operational artifact and MR's runbook is accepted.

Preparation is published in [BK PR #51](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/51), head `75bcdee07c2a52eb6ea3d694b77ecaa408e51afe`; MK (`DizzyWaters`) is the requested reviewer. The PR is open and unmerged.
