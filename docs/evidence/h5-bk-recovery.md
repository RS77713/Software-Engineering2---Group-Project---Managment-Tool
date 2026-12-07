# H5 independent recovery expectations — BK

**Preparation only; no rollback, return, backup or restore has been executed by BK.** Updated 7 December 2026 on `codex/bk-h5-recovery-evidence`, against `main` at `fd94aae684273c10de34e62f9952a1cedc359756`. BK remains a non-author of MR's recovery procedure. The recovery plan in [PR #48](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48) is accepted, and the reviewed executable runbook from [PR #49](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/49) is merged. EM's actual operational release remains a prerequisite; this preparation does not establish one. [Issue #47](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/47) remains open.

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

This is a future, gated procedure—not an execution result. Use one named synthetic store in the dedicated EM environment. Keep the tooling checkout available. Record commands, complete output and exit, timestamps, artifact/store identities, and expected-versus-actual results. A stage is complete only when its command and every stated assertion pass.

#### A.0 Prepare and identify artifacts before any startup

Do not create/start an app until **both** artifacts are successfully prepared and registered. Follow the runbook's “Prepare and identify the two artifacts” section with pinned Node 24/npm 11.19.1, a dedicated fresh root, clean detached worktrees at retained H4 SHA `c582623190951bcbbbd5bfab766d6aea89a2f672` and EM's actual operational tag's peeled SHA, then run `npm ci`, `npm run verify:sqlite`, and `npm run build` in each worktree. Register each artifact with its exact SHA and save both registration records, build outputs, runtime versions and clean-worktree checks. Confirm each registration's source SHA, lock/config/schema/build fingerprints and served-file identity match the intended artifact. Any failed command, dirty worktree, missing registration or fingerprint mismatch fails A.0: preserve output and stop; do not create/start a store or app.

The runbook command sequence is the checklist source; substitute only the recorded operational peeled SHA:

```sh
tool="$PWD/scripts/h5-recovery.mjs"
H4=c582623190951bcbbbd5bfab766d6aea89a2f672
CANDIDATE='RECORDED_OPERATIONAL_PEELED_SHA'
root="$(node "$tool" init h5-recovery | node -p "JSON.parse(require('node:fs').readFileSync(0,'utf8')).root")"
git worktree add --detach "$root/artifacts/h4" "$H4"
git worktree add --detach "$root/artifacts/candidate" "$CANDIDATE"
(cd "$root/artifacts/h4" && npm ci && npm run verify:sqlite && npm run build)
(cd "$root/artifacts/candidate" && npm ci && npm run verify:sqlite && npm run build)
node "$tool" register-artifact "$root" h4 "$H4"
node "$tool" register-artifact "$root" candidate "$CANDIDATE"
```

Run and inspect these one at a time; the block documents the exact sequence and is not permission to continue past a failed step. Require successful exit and expected output at every line before the next line. Preserve both worktrees, registrations and outputs through the independent check and runbook cleanup decision.

#### A.1 Create and verify the closed baseline, then back it up

Only after A.0 passes, run `node "$tool" create-store "$root" retained`. While no app is running, run `node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-before.json"`. Compare the **complete closed SQLite state**—schema/version, every expected row and no extras, sequences, integrity, FKs, and marker Bug 5's exact per-store UUID and fields—to the independent table above. Only after that comparison passes, run `node "$tool" backup "$root" stores/retained retained-safe`; verify the resulting backup manifest and digest match the registered, closed source. Any create, inspect, comparison, backup or manifest failure ends this attempt: preserve output, files and digests; do not start an app.

#### A.2 Operational → H4 → operational, using HTTP while running

1. Start `node "$tool" run "$root" candidate stores/retained 0` only after A.0 and A.1 passed. While it runs, check readiness/served candidate identity and use HTTP only for `/api/health`, `/api/bugs/5` and `/api/bugs/1`. Compare the returned marker's complete literal values and Bug 1's case 10/result 50/run 40 and canonical reproduction to the expected values. Do **not** call `inspect-store`, query SQLite, or perform a full logical-state comparison while the child holds the environment lease.
2. If startup, any HTTP status/body assertion, or artifact/store identity check fails, preserve the original failure and attempt the documented clean stop immediately; capture its acknowledgement/exit. End this attempt without starting H4. If checks pass, press Enter/use the documented stop, save the `stopped` acknowledgement with exit 0, and only then run `inspect-store` on the closed retained store. Compare the full state with A.1's baseline and independent oracle. Do not start H4 unless stop and all post-stop comparisons pass.
3. Start the registered H4 artifact with the same store using `node "$tool" run "$root" h4 stores/retained 0`. While running, verify readiness/served H4 identity and repeat only the three HTTP checks (health, marker 5, Bug 1); do not inspect SQLite. On any failure, preserve evidence, attempt clean stop, and end this attempt. If checks pass, require acknowledged stop/exit 0; then inspect the closed store and compare all rows, schema, sequence, integrity and FKs to the unchanged baseline. Do not return to operational unless those checks pass.
4. Start the registered operational artifact again against that same store. While running, verify readiness/identity and repeat the three HTTP checks. Apply the same immediate failure capture/clean-stop/end rule. On success, require acknowledged stop/exit 0, then inspect the closed store and compare its full state to the original baseline. Only this passing post-stop comparison completes the sequence. Preserve registrations, worktrees, safe backup and evidence until the independent check and runbook cleanup decision.

#### A.3 Denied reopen and failure rules

Test missing, empty/version-0, changed/wrong-identity and incompatible stores only as documented expected-denial cases, with before/after path, registration, companion and digest evidence. A denial is a passing case only if it occurs before writable startup and the expected files/registration remain unchanged. After each denied command, stop this attempt if the observed status or state differs from the expected denial; do not proceed to the next artifact or recovery stage.

**Global stop gate for A and B:** after any failed prerequisite, command, exit, identity check, HTTP assertion, manifest check, data comparison, or unexpected denial outcome, stop progression immediately. Preserve the original output/exit, actual state and relevant paths/digests. If an app is running, attempt the runbook's clean shutdown and preserve its acknowledgement/exit; do not start another version or stage. If shutdown is interrupted/unacknowledged or the store is unsealed/not quiescent, preserve the suspect store and ownership lock for operator inspection—do not inspect through a second process, restart, copy, restore over it or clean it. If a command failed after reserving a destination, preserve that path/listing/digests and do not delete or reuse it. Expected denials count as passing only when their prescribed rejection and unchanged-state assertions both pass. Never turn a failed or uncertain run into a pass.

### B. Separate fresh-target restoration with the same gates

Use the successfully prepared and registered operational artifact from A.0; recheck its clean source SHA and registration before starting the restored-store app. If A.0 did not pass, do not begin B. No managed operation/app instance may be active concurrently.

1. **Independent source gate (closed):** run `node "$tool" create-store "$root" restore-source`, then `node "$tool" inspect-store "$root" stores/restore-source > "$root/evidence/restore-before.json"` while no app is running. Compare every table's complete rows, exact Bugs 1–5 including this store's marker UUID/fields, sequences (`bugs=5`), schema/version, integrity and FKs to the independent expectations. Stop if anything fails; do not back up.
2. **Backup gate (closed):** only after step 1 passes, run `node "$tool" backup "$root" stores/restore-source restore-safe`. Require successful exit, exclusive new destination and manifest/source digest agreement; preserve source and backup. A failed backup or manifest assertion ends B; do not restore.
3. **Restore gate (closed):** only after step 2 passes, ensure the restore destination is new/unoccupied and run `node "$tool" restore "$root" restore-safe restored`. Require successful exit. Before any app startup, run `node "$tool" inspect-store "$root" restores/restored > "$root/evidence/restore-after.json"` and compare the entire closed restored state to the independent pre-backup oracle and backup manifest: exact rows with no extras, schema/version, `sqlite_sequence.bugs=5`, integrity/FKs and unchanged source marker UUID/values. Any identity, manifest, row, digest or destination assertion failure ends B; do not start the restored app.
4. **Restored application gate:** only after steps 1–3 and artifact recheck pass, run the exact operational artifact against `restores/restored`. While running, use HTTP only: check readiness/served identity and GET `/api/bugs/1`, then send the runbook's complete PUT payload and check HTTP 200 plus an independent GET. Require title `Synthetic restored defect`, status `in-progress`, exact description, Major severity, case 10, result 50/run 40 and original `createdAt`; `updatedAt` must be a valid generated timestamp. Preserve the marker Bug 5 and all other rows. Do not use `inspect-store` or query SQLite while the app holds the lease. If any startup, request, response or read-back assertion fails, retain the failure and attempt clean shutdown; end B without reporting success.
5. **Closed restore success gate:** after the successful HTTP checks, require the documented shutdown acknowledgement and exit 0. Only then inspect the closed restored store. Compare its entire state to the independent expected state plus exactly the permitted Bug 1 title/status/update-time transition; all Bugs 2–5, marker fields, all case/suite/run/result rows and `sqlite_sequence.bugs=5` must remain unchanged. Confirm source store and backup/manifest digests are unchanged. Any failed post-stop comparison ends B; preserve all evidence and report the failure. Record restoration as successful only after every preceding gate has passed.

For both B's source and restore destinations, retain occupied/empty/companion-only, missing source, wrong/substituted identity, incompatible schema, invalid manifest and link-escape denial checks with unchanged before/after listings and owned sentinel digests. Apply the global stop gate above to every expected-denial check. Preserve all logs, registrations, worktrees, safe copies and evidence through the independent check and the runbook cleanup decision; clean only environment-owned paths after that decision.

## Review of MK PR #50

Reviewed actual PR head `651a9168b0c87d76633df64a77acbfdd97a0d54f`. Static checks: compared `scripts/verify-h5-acceptance.mjs`, its evidence and recorded outputs with the accepted H5 plan and the literal H4 fixtures; checked the command/exit and environment captures; inspected the commit's GitHub Actions **Baseline checks** run `47553848706`, completed successfully. I did not rerun the acceptance/recovery harness because it performs the assessed fresh backup/restore work before the release/runbook prerequisites are met.

Finding sent to MK: the script sets `before = await inspectStore({ root, store })`, then uses `before.logical` as the expected database for rejection and restore comparisons. It asserts the new Bug 6 literally, but it does not independently assert that the initial full database (H4 cases 10/20, suite 30, run 40, result 50, Bugs 1–4, schema/sequence/integrity/FKs) matches the literal fixture before backup. As written, it proves consistency of the observed source snapshot through backup/restore and unchanged state around rejected writes, but could accept a source fixture that was already wrong. Requested an independent literal H4-plus-named-H5 manifest assertion before backup, with restored state compared to that assertion. [Request-changes review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/50#pullrequestreview-6205216518), reviewed SHA `651a9168b0c87d76633df64a77acbfdd97a0d54f`.

## Pending work and limits

No operational recovery output, real incident or actual limitation response is claimed here. The H4-derived manifest and review are preparation; they do not complete rollback/return or restoration. The H5 plan's prospective H6 idea is release-identity diagnostics because current health reports only `ok`; reassess it against actual execution rather than reporting it as an observed incident. Keep release readiness, tag and recovery results pending until EM publishes the actual operational artifact and MR's runbook is accepted.

This preparation is maintained in [BK PR #51](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/51). It remains open and unmerged; MK (`DizzyWaters`) is asked for a targeted re-review of the artifact-preparation, shutdown-before-inspection and failure-stop gates.
