# H5 recovery record and independent expectations — BK

**Actual synthetic recovery executed 7 December 2026** on `codex/bk-h5-recovery-execution`, based on `main` at `75c6f6260219addabe4d41539023d4fb3e5b3379`. BK remains a non-author of MR's recovery procedure. The recovery plan in [PR #48](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48) is accepted, and the reviewed executable runbook from [PR #49](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/49) is merged. EM published operational release `v1.0.0` (annotated tag object `c455be89ff777f1fdd0c02702836bcf920ce1b0c`, peeled commit `4b412b36b35e28e7d37cd309573d8341ae3a9874`); retained H4 is `c582623190951bcbbbd5bfab766d6aea89a2f672`. Actual results and original captures are recorded below. [Issue #47](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/47) remains open pending independent review and consolidated H5 acceptance.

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

This was the pre-run gated procedure. Its actual outcome is recorded in “BK's actual execution” below. Use the same gate interpretation when reproducing the run; a stage passes only when its command and every stated assertion pass.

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

## BK's actual execution

Run record: 7 December 2026, named synthetic root recorded in [`root-attempt5.txt`](captures/bk-h5-execution-2026-12-07/root-attempt5.txt), environment id `5eb45d65-1d96-412c-bdf2-5aed0f255c04`. The isolated host was macOS 27.0.0, arm64, Node `v24.20.0`, npm `11.19.1`; native SQLite was `3.53.4` with the `darwin-arm64` binding and write/read probe passed. Commands use the README's pinned wrapper `npx --yes --package npm@11.19.1 npm …`. The exact command ledger is [`commands-attempt5.md`](captures/bk-h5-execution-2026-12-07/commands-attempt5.md); raw outputs, original manifests and per-command exits are in the same capture directory.

### Artifact gate

The two clean detached worktrees were H4 `c582623190951bcbbbd5bfab766d6aea89a2f672` and operational release `v1.0.0` peeled SHA `4b412b36b35e28e7d37cd309573d8341ae3a9874`. In each worktree `npm ci`, `npm run verify:sqlite`, `npm run build`, and artifact registration exited 0. Both native probes passed and both Vite production builds completed. Both checkouts were clean at their exact source SHA. The registration records show matching app/schema/lock/config/build and served-file SHA-256 values across the two artifacts; see `register-h4-attempt5.json`, `register-candidate-attempt5.json`, `source-checks-attempt5.txt`, and the six install/SQLite/build logs.

### A. Operational → H4 → operational, same retained store

Expected: each registered artifact opens the same compatible retained store, returns health 200, exact marker Bug 5, and linked Bug 1 (case 10/result 50/run 40); each clean stop is acknowledged; full closed state remains identical to the independent pre-run fixture.

Actual: store `stores/retained`, marker Bug 5 `H5 fixture 9b99510d-1d7e-4102-9ad2-44946fc1867c`, file id `16777230:8808751`. Before startup, the complete closed database matched the independent literal oracle: exact cases 10/20, suite 30 and both links, run 40, result 50, Bugs 1–5, schema v1, `bugs` sequence 5, integrity `ok`, zero FK violations. Closed baseline SHA-256 was `39e449be926dd049f0be5ef9c3545d8cc9ebac54c8d31db19481ca2695ce5bd7`; the retained safe backup image and source matched that digest and the manifest recorded the same complete logical state. See [`retained-backup-manifest-attempt5.json`](captures/bk-h5-execution-2026-12-07/retained-backup-manifest-attempt5.json), [`retained-backup-hashes-attempt5.txt`](captures/bk-h5-execution-2026-12-07/retained-backup-hashes-attempt5.txt), and [`retained-backup-oracle-attempt5.txt`](captures/bk-h5-execution-2026-12-07/retained-backup-oracle-attempt5.txt).

| Stage | Expected vs actual | Evidence |
| --- | --- | --- |
| Operational release, `4b412b3…` | Expected readiness on the registered artifact and retained path; actual `127.0.0.1:52444`, HTTP 200 for health, Bug 5, Bug 1; exact marker/reproduction/source links matched. Enter shutdown acknowledged, exit 0. | `a1-operational-live-attempt5.txt`, `a1-operational-{health,bugs-5,bugs-1}-attempt5.txt`, `a1-operational-http-assertions-attempt5.txt` |
| Retained H4, `c582623…` | Expected same store and values; actual `127.0.0.1:52486`, all three HTTP checks 200 and exact. Enter shutdown acknowledged, exit 0. | `a2-h4-live-attempt5.txt`, `a2-h4-{health,bugs-5,bugs-1}-attempt5.txt`, `a2-h4-http-assertions-attempt5.txt` |
| Operational return, `4b412b3…` | Expected same store and values; actual `127.0.0.1:52524`, all three HTTP checks 200 and exact. Enter shutdown acknowledged, exit 0. | `a3-operational-live-attempt5.txt`, `a3-operational-{health,bugs-5,bugs-1}-attempt5.txt`, `a3-operational-http-assertions-attempt5.txt` |

After **each** acknowledged shutdown, the full closed database was inspected and compared against both the original logical manifest and independent fixture oracle. All three comparisons passed with all rows, source associations, sequences, schema, integrity and FKs unchanged. Post-stop closed-file digests were respectively `8dfd2b6aa49f074308b71af2019aaf8ff0a352ee1346f25ebd2b915ca20bca0f`, `3fee1603f90f7ec5d46890ce362c5006e40e05db7f874d4e306ae07451885f0f`, and `df320e62ef897cc59dd057b50a7ad81ad0c1c21c2956222f90d4659b65768dff`. The complete logical comparisons passed despite those byte digests changing after normal open/clean-stop.

### B. Independent source → backup → fresh target → Bug 1 update

Expected: write the independent source expectations before backup, create a closed consistent backup, restore to a new target, verify every row/invariant before startup, update Bug 1 through HTTP, then prove persistence after acknowledged shutdown while the original source and backup remain unchanged.

Actual: independent source `stores/restore-source` had its own marker `H5 fixture 76cc3846-023b-4470-9c4a-c124fd8bc80e`. Before backup, the full closed database passed the independent literal H4+H5 oracle. Source digest was `5dfd998d8bda806faf97b7a26df2a0f27deec6eb5a905e104f1d3242b9cb8558`. The backup snapshot digest matched, and its manifest matched the source's full logical data. Restore created new target `restores/restored` (new directory/file identity); before app start its complete logical state, marker, schema, sequences (`bugs=5`), integrity and FKs matched both the pre-backup oracle and manifest exactly.

The operational app served `127.0.0.1:52602`. Initial Bug 1 GET returned HTTP 200 with the expected original title/status, case 10, result 50, run 40 and `createdAt=2026-12-03T12:00:00.000Z`. The runbook PUT returned HTTP 200 for title `Synthetic restored defect`, status `in-progress`, same reproduction text, Major severity and `testCaseId=10`. The following independent GET returned the same updated record, with `sourceResultId=50`, `sourceRunId=40`, original `createdAt` retained, and canonical generated `updatedAt=2026-12-07T18:13:19.304Z`. The runner acknowledged stop with exit 0. Only after that, full closed SQLite inspection confirmed exactly the permitted Bug 1 title/status/updatedAt change; all other bugs (including marker 5), tables, source links, sequences, schema, integrity and FKs were unchanged. After the update, source database and backup image still hashed to `5dfd998d8bda806faf97b7a26df2a0f27deec6eb5a905e104f1d3242b9cb8558`; the backup manifest remained `7d24e462f869bedde622faccbe46701b52df34261507401926353249177c5cad`.

Evidence: `restore-source-before-attempt5.json`, `restore-source-oracle-attempt5.txt`, `restore-backup-manifest-attempt5.json`, `restore-backup-hashes-attempt5.txt`, `restore-before-app-attempt5.json`, `restore-before-app-oracle-attempt5.txt`, the `b-bug1-*` HTTP records, `b-restored-operational-live-attempt5.txt`, `restore-after-put-attempt5.json`, `restore-after-put-oracle-attempt5.txt`, and `restore-protected-*` hashes/assertions.

### Observed limitation, warnings, and stopped attempts

One observed limitation was filesystem-level: normal server open/clean-stop changed the SQLite file SHA-256 while full logical data stayed identical. Response: preserve every pre/post digest, require the runbook's acknowledged shutdown, and compare the complete closed logical state against the independent oracle; do not treat byte-for-byte DB identity as a persistence invariant. The original safe backup remained intact.

Captured install output consistently included npm's warning `Unknown env config "global-ignore-file". This will stop working in the next major version of npm.` The successful `npm ci` executions reported 0 vulnerabilities; that result does not establish the warning's future compatibility impact or disposition. Early attempts were stopped at their failing gates and did not count as recovery results: initial default-sandbox `npm ci` hit `ENOTFOUND registry.npmjs.org`; a following unapproved npm-wrapper invocation stalled and was interrupted (130); a fresh prep attempt's SQLite check failed because that attempt had not completed `npm ci` (1); another prepared attempt's server bind failed `listen EPERM: operation not permitted 127.0.0.1` before the recovery demonstration. Captures preserve these failures and the later authorized fresh attempt; no failed attempt was resumed or counted as passed. The successful attempt used explicit network/loopback authorization, fresh named roots, and did not suppress warnings or enable install scripts.

## Remaining H5 work and limits

The two requested synthetic recovery demonstrations passed on this machine and artifact pair. This does not claim Windows execution, public deployment, real personal data handling, power-loss recovery, or a universal recovery guarantee. An interrupted or unsealed store still requires operator inspection. Preserve both artifacts, roots, backup and evidence until MK's independent review and the team's retention/cleanup decision. Issue #47 remains open until the independent review and consolidated acceptance are recorded.

The H5 plan's prospective H6 idea is release-identity diagnostics because health currently reports only `ok`; reassess that separately against the actual evidence. BK's execution record is in [PR #56](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/56), with MK (`DizzyWaters`) review requested. It must remain unmerged.
