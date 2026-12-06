# H5 independent recovery expectations — BK

**Preparation only; no rollback, return, backup or restore has been executed by BK.** Updated 6 December 2026 on `codex/bk-h5-recovery-evidence`, against `main` at `fd94aae684273c10de34e62f9952a1cedc359756`. BK remains a non-author of MR's recovery procedure. The recovery plan in [PR #48](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48) is accepted, and the reviewed executable runbook from [PR #49](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/49) is merged. EM's actual operational release remains a prerequisite; this preparation does not establish one. [Issue #47](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/47) remains open.

## Independent expected H4 fixture data

These expected values come from the literal [v0.2.0 Bug fixture](../../server/test/fixtures/h4-v020-bugs.js) and its [SQL fixture](../../server/test/fixtures/h4-v020-bugs.sql). Compare against this independent record, not values read from the eventual restore target. Store/API camel-case names are shown for Bugs; SQL columns are snake-case.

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
| Marker Bug 5 | Title `H5 fixture <UUID from this store's create-store receipt>`; description `Synthetic retained store marker`; severity Minor; status open; `testCaseId`, `sourceResultId`, and `sourceRunId` null; `createdAt` and `updatedAt` both `2026-12-05T00:00:00.000Z`. Record the literal UUID separately for each newly registered store. |
| Exact rows and sequences | Exactly cases 10/20, suite 30, run 40, result 50, Bugs 1–5, and the two suite links above; no missing or extra rows. `sqlite_sequence`: test_cases 20; suites 30; test_runs_v2 40; test_run_results 50; **bugs 5**. |

For retained-store rollback/return, preserve the marker UUID and all its values across operational → H4 → operational. For the separate restoration source, record that store's own marker UUID before backup and require the restored copy to retain it unchanged. Expected fixture rows stay unchanged unless the named Bug 1 update in section B.4 is performed. Before any writable app/database import, require a preflight confirming an existing registered store, matching identity and compatible schema; health alone does not prove artifact or data identity.

## Expected recovery assertions

### A. Initial operational → H4 → operational checklist

Use one named synthetic store created and registered once in the dedicated EM operational environment. Keep the tooling checkout available. Record every command, output, exit, timestamps, app identity, store identity and expected/actual comparison. These commands/checks are future steps, not results:

```sh
node "$tool" create-store "$root" retained
node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-before.json"
node "$tool" backup "$root" stores/retained retained-safe
node "$tool" run "$root" candidate stores/retained 0
# after the acknowledged candidate stop:
node "$tool" run "$root" h4 stores/retained 0
# after the acknowledged H4 stop:
node "$tool" run "$root" candidate stores/retained 0
# after the acknowledged returned-candidate stop:
node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-after.json"
```

Before the first startup, inspect the initial operational store and verify the safe compatible `retained-safe` backup against its registered closed-store identity and manifest/digest. Do not copy a live or unsealed database.

1. **Initial operational baseline:** record EM's operational tag object and peeled SHA, served/build/source identity, lock/config/build fingerprints, MR's accepted runbook SHA, environment, registered store ID/path and manifest/digest. Confirm the store is the expected existing H4-compatible database before starting a writer. Read `/api/health`, `/api/bugs/5`, and `/api/bugs/1`; compare the marker's complete literal values and Bug 1/source links with this independent table. Record the full logical snapshot and SQLite integrity/FK/sequence checks.
2. **Stop operational:** use the runbook's documented stop (Enter/helper) and preserve its acknowledged `stopped`, exit-0 output. Do not copy or switch versions while the writer/handles remain open. Confirm the same registration points to the same store and expected sealed-store identity.
3. **Run H4:** preflight that exact registered store before writable startup; start fixed H4 SHA `c582623190951bcbbbd5bfab766d6aea89a2f672`. Verify the served H4 identity, then read health, `/api/bugs/5` and `/api/bugs/1`. Compare marker and linked Bug values, plus the full logical state, against the baseline. Require Bugs exactly 1–5 and `sqlite_sequence.bugs=5`; no migration or implicit reseeding is expected.
4. **Stop H4:** acknowledge clean stop and exit 0. Check the store is quiescent/sealed and the registration/path is unchanged before returning.
5. **Return to operational:** preflight the same registered store again, start EM's exact recorded operational artifact, and repeat health, marker Bug 5, linked Bug 1 and full logical-state comparisons. The marker UUID/data, Bug 1 case 10/result 50/run 40, and all other expected rows must match the initial baseline.
6. **Stop returned operational:** preserve acknowledged shutdown and exit 0; inspect the closed store and compare manifest, rows, sequences, integrity and FK results. Reconcile any runbook-permitted write explicitly; otherwise there must be no unexplained data changes. Keep logs/artifacts before any cleanup.

**Failure handling for A and all managed operations:** run only one managed operation and one app instance at a time. Missing, empty/version-0, wrong-identity or incompatible stores must be refused before writable startup; verify no creation, migration, seed, registration change or file mutation. An occupied/reserved destination (including empty directory or journal/WAL/SHM-only directory) must be denied unchanged. If a command fails after destination reservation, preserve that path and its listing/digests, do not delete/reuse it, and choose a new unique destination only after recording the failure. If a run is interrupted, shutdown is unacknowledged, or the store is not sealed/quiescent, preserve the suspect store and ownership lock for operator inspection; do not restart, copy, restore over it or clean it until the operator resolves ownership/state. Copy only a sealed, quiescent store with the expected journal mode, registration digest and no unaccounted companions. Record each failure, exit and before/after state; never convert a failed or uncertain run into a pass.

### B. Separate fresh-target restoration

1. Before backup, compare the source's full logical data to the literal expected values above. Record schema/version, every table's complete expected rows, IDs, `sqlite_sequence`, integrity and FK results. Include marker Bug 5 with the source store's exact registered UUID title and complete expected values. Reject any missing or extra row; do not derive expected data from backup or restore output.
2. Stop/quiesce the source writer and preserve its acknowledged shutdown. Exclusively reserve a new backup destination, create the consistent backup and record manifest identity/hash. Retain the source and backup unchanged. A destination that already exists—including empty or containing only `-wal`, `-shm` or `-journal`—must be denied before a database open and left listing/digest-identical.
3. Exclusively reserve a distinct previously nonexistent restore destination. Verify the backup manifest and compare restored logical state against the independent pre-backup expectations, including exact Bugs 1–5 and `sqlite_sequence.bugs=5`; marker Bug 5 must keep its source UUID and every listed value. Record/register actual store identity. Denied missing, substituted/wrong identity, incompatible schema, invalid manifest, link escape and occupied-target cases must preserve before/after listings and every owned sentinel digest.
4. **Runbook-matched restored Bug update:** after preflight, start the exact operational artifact against the restored store and PUT to `/api/bugs/1` this complete runbook payload: `{"title":"Synthetic restored defect","description":"Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent","severity":"Major","status":"in-progress","testCaseId":10}`. Expect HTTP 200 and Bug 1 title `Synthetic restored defect`, status `in-progress`, same ID, description, Major severity, case 10, source result 50/run 40 and original `createdAt`. The response, independent GET/read-back and closed-store inspection must agree. `updatedAt` must be a valid timestamp generated by the successful update; do not prescribe a fixed clock value. Bugs 2–5 (including marker Bug 5's exact title/UUID and all values) and all case/suite/run/result rows remain unchanged; `sqlite_sequence.bugs` remains 5. Confirm the original source store and backup/manifest digests are unchanged.
5. Acknowledge clean shutdown and close handles before closed-store inspection. Record actual commands, outputs/exits, manifest, hashes, source/tested SHAs, and expected-versus-actual results. Only clean paths owned by this named synthetic environment after all evidence and rechecks are preserved.

## Review of MK PR #50

Reviewed actual PR head `651a9168b0c87d76633df64a77acbfdd97a0d54f`. Static checks: compared `scripts/verify-h5-acceptance.mjs`, its evidence and recorded outputs with the accepted H5 plan and the literal H4 fixtures; checked the command/exit and environment captures; inspected the commit's GitHub Actions **Baseline checks** run `47553848706`, completed successfully. I did not rerun the acceptance/recovery harness because it performs the assessed fresh backup/restore work before the release/runbook prerequisites are met.

Finding sent to MK: the script sets `before = await inspectStore({ root, store })`, then uses `before.logical` as the expected database for rejection and restore comparisons. It asserts the new Bug 6 literally, but it does not independently assert that the initial full database (H4 cases 10/20, suite 30, run 40, result 50, Bugs 1–4, schema/sequence/integrity/FKs) matches the literal fixture before backup. As written, it proves consistency of the observed source snapshot through backup/restore and unchanged state around rejected writes, but could accept a source fixture that was already wrong. Requested an independent literal H4-plus-named-H5 manifest assertion before backup, with restored state compared to that assertion. [Request-changes review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/50#pullrequestreview-6205216518), reviewed SHA `651a9168b0c87d76633df64a77acbfdd97a0d54f`.

## Pending work and limits

No operational recovery output, real incident or actual limitation response is claimed here. The H4-derived manifest and review are preparation; they do not complete rollback/return or restoration. The H5 plan's prospective H6 idea is release-identity diagnostics because current health reports only `ok`; reassess it against actual execution rather than reporting it as an observed incident. Keep release readiness, tag and recovery results pending until EM publishes the actual operational artifact and MR's runbook is accepted.

This preparation is maintained in [BK PR #51](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/51). It remains open and unmerged; MK (`DizzyWaters`) is asked to re-review the updated checklist.
