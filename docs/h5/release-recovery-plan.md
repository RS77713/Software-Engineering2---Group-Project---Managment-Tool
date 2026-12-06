# H5 release and recovery plan

Status: **accepted 2026-12-05** in [MR review6203393107](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48#pullrequestreview-6203393107) at `c61bd0cecb9ea0e9426a98a493d6349586c65923`, merged as `d487c6c8b2993d49007099386d1bad11d3885407`. EM owns this decision and release coordination. This document records accepted criteria and the historical proposal; current actual results and outstanding findings belong in the [evidence index](../evidence/H5.md). It does not itself establish execution or release. [Complete brief](lecturer-brief.md); [parent #44](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/44).

## Scope and retained versions

Operate the H4 improved Bug workflow in an isolated synthetic environment. Add only the managed-store, artifact-identity and recovery support needed to demonstrate acceptance, a relevant path boundary, application rollback/return and separate data restoration. Reuse the current dependency graph, ordinary CI, H3 acceptance/sensitivity evidence and H4 fixtures. No accounts, public deployment, schema migration or additional product module is planned.

| Reference | Exact identity / use |
| --- | --- |
| Part I baseline | `part1-baseline` -> `bc304f1d954cb1e55d5ec7cdd06e49bba455613e`; preserve history. |
| Early release | `v0.2.0` -> `90176e2d56567ba118fe95a877adcd0bb0705c69`; preserve tag, fixture provenance and historical evidence. |
| H4 assessed runtime | `4fa2f42fe178feef1b93d823fa69ed6a573fb4bc`; accepted [H4 index](../evidence/H4.md). |
| Starting H4 delivery / proposed rollback target | `c582623190951bcbbbd5bfab766d6aea89a2f672`; contains the accepted H4 runtime and final evidence/status. Build and retain it before the operational release; record source, lock/config and build fingerprints. |
| Proposed operational release | Annotated `v1.0.0`, if still unused when publishing. Actual release commit, tag object, peeled SHA, assets and CI are pending. |

Use the most recent accepted H4 version as rollback target so recovery retains the three-field improvement. A fixed full SHA and retained build identify that target; moving `main` does not. Recheck actual schema/configuration compatibility after H5 implementation. If incompatibility is introduced, revise the plan and use an explicitly retained compatible synthetic store; do not imply code rollback reverses a migration or data change. Keep previous artifacts and tags unchanged.

## Readiness gap and minimal operating design

Source inspection shows `scripts/start-isolated.mjs` deliberately creates a fresh database on every launch and ignores inherited database paths. That is useful for fresh smoke checks but cannot reopen a restored or retained store. Preserve this command and ordinary startup. MR will supply a separate managed runner and a short executable `docs/h5/runbook.md`; command names and exported interfaces are implementation deliverables, not existing commands asserted by this plan.

The managed environment must:

- Create a named, marker-owned temporary root containing separate artifact, store, backup, restore and evidence locations. Use only synthetic data. Reject unsafe paths before opening or modifying them: traversal, real-path/link escapes, missing backup source, existing backup/restore destination or invalid manifest/digest. Resolve existing parents as well as requested paths; avoid check-then-overwrite behavior.
- Separate an explicit synthetic fixture-creation operation from reopening a retained/restored store. Rollback, return and restored-store startup require an **existing registered owned store**, checked against its independently recorded path/content identity and the selected artifact's compatible schema **before writable app/db import**. Quiesce/close the owned store before this preflight; reject missing, wrong-identity, unexpected version0/empty or incompatible stores without creating directories/files, migrating, seeding or changing existing data/companions. Use a demonstrated non-mutating identity/schema preflight, not writable initialization as validation. The driver's [`readonly`/`fileMustExist` options](https://github.com/WiseLibs/better-sqlite3/blob/v13.0.3/docs/api.md#new-databasepath-options) inform implementation but do not alone prove expected identity or side-effect-free WAL inspection. Hold exclusive ownership through validation and startup; recheck identity at handoff. Explicit fixture creation is the only mode allowed to initialize new synthetic data.
- Allocate each backup and restored store in its **own new destination directory**, exclusively reserved under the owned root before any SQLite destination open. Reject an already-existing destination directory even if the main database filename is absent or the directory is empty. This covers the full file set, including `-wal`, `-shm` and `-journal` companions; never delete existing companions to make a destination appear fresh. Retain the reserved directory identity through the write and reject replacement/link escape.
- Run a fresh child per artifact/store, set the selected database environment before importing app/db, discard inherited `DB_PATH`, `TEST_DB_PATH` and `HOST`, bind explicitly to `127.0.0.1`, and validate the chosen/free port. Never fall back to `server/data.sqlite` or a user's working store.
- Report actual artifact/source SHA, lock/config/build identity, listener/process and selected store. Record served asset fingerprints or an equivalent check against the retained build. `/api/health` currently reports only `status: ok`; it cannot establish version or data identity. Internal package version `0.1.0` alone is also insufficient.
- Close HTTP, database and snapshot handles before switching artifacts, copying a quiescent store or cleanup. Use a portable acknowledged shutdown rather than assuming a forced process kill flushed SQLite, especially on Windows. Reject active/conflicting ownership and clean up only paths verified to belong to this environment.

The app enables SQLite WAL. Use a consistent snapshot through the installed `better-sqlite3` backup API or an equivalently demonstrated safe procedure, with explicit fresh-destination guards. SQLite documents the [snapshot mechanism](https://www.sqlite.org/backup.html) and [WAL storage behavior](https://www.sqlite.org/wal.html). A bare live main-file copy can omit committed WAL contents; a destination API that accepts existing files does not itself enforce our no-overwrite rule. Quiesce the owned writer while capturing the expected logical manifest and backup so their relationship is unambiguous.

## Acceptance, exploration and trust boundary

MK reuses/extends one retained executable Bug journey: create a valid report, read/update/re-read the three intended reproduction values, retain linked case/source identity and reject an invalid write with the complete stored record unchanged. Retain H1 validation/lifecycle and H4 C1-C6 criteria. Link reused UI/transport/browser evidence to its actual source and scope; a new API/SQLite run does not establish keyboard, focus or layout behavior.

The H5 trust rule is a local recovery path/input boundary: an allowed fresh destination inside the owned root works; outside-root, link-escape or already-existing destinations are denied before data changes. Test denied requests using sentinels wholly owned by the test environment, including an out-of-store sentinel still inside its overall temporary root. Verify sentinel and retained backup/original hashes remain unchanged. Reject malformed or mismatched backup manifests. Retained API read-only/unknown-field rejection is supplementary integrity evidence, not authentication. No real user path is a negative-test target.

Include denied reopen selections for both a missing store and an existing wrong-identity in-root store, plus a denied occupied destination containing only SQLite companion files with no main database. Compare directory entries and complete existing file digests before/after rejection: missing paths stay absent and existing data/companions remain unchanged. Run the positive explicit fixture creation, valid retained-store reopen and fresh-directory restore separately. These checks must fail before writable initialization, not merely detect a bad marker after launch.

Perform one short risk-focused exploration of wrong-store selection or accidental overwrite. Record actual inputs, observations and response even if no bug is found. The fresh-only launcher limitation above is a source-inspected finding; it becomes an executed H5 result only when the replacement path is checked. Inspect changed dependency/configuration identity and fresh full/production audit signals before release. Investigate actual findings, fix verified in-scope defects with regression or explain the effective control and limits. Scanner counts are not verified exploits; do not seed faults or force unrelated upgrades.

Historical captures are immutable evidence. In particular, the H4 browser harness writes into its capture folder: do not rerun it there. Extract any reusable checks into scripts/tests and write new H5 outputs separately.

## Predeclared bounded operational observation

Proposed objective, subject to this plan's review **before measurement**: on one named local managed instance containing a saved synthetic Bug, perform **5 warmup reads**, then **20 sequential GET requests** for that Bug. All **20/20** must return HTTP 200 and the expected saved fields. The nearest-rank **p95 latency objective is <=250 ms**, measured with a monotonic timer from request start through complete response-body read. For 20 measured samples, sort ascending and select sample 19 (one-based); warmups are excluded.

The rationale is responsive interactive reads for this small local QA workflow. Record all measured samples in milliseconds, success numerator/denominator, expected/actual fields, p95, exact artifact/store/runtime/host and workload. This is a single-process loopback observation, not a general SLA, load study or mandatory CI timing gate. Do not adjust the objective to fit results. Report misses and their response; preserve the first result and distinguish any justified corrected run. MK owns measurement and interpretation; BK reviews the record.

## Two separate recovery demonstrations

### A. Application rollback and return

After the reviewed operational tag exists, BK executes MR's accepted runbook as a non-author in a named owned environment:

1. Prepare/register the known synthetic store through explicit fixture creation or an accepted restore, then close it and record its expected identity/schema. Preflight that existing store before importing the actual operational app for writes. Record full source/build/config identity and known records/marker before switching. Retain a safe compatible copy.
2. Stop cleanly, select the retained H4 artifact at `c582623190951bcbbbd5bfab766d6aea89a2f672`, preflight the existing recorded compatible store without modifying it, then start. Verify actual version/build identity, health and known-Bug smoke/acceptance on **that store**, including retained source identity.
3. Stop cleanly, return to the exact operational artifact only after the same existing-store identity/schema preflight, and repeat version and same-store behavior checks. Record actual commands, exit/readiness/shutdown observations, from/to identities, store and expected/actual results.

`smoke:h2` creates its own fresh database. It remains a useful regression check but cannot by itself prove retained-store recovery. Reject missing/empty/wrong stores before writable startup; the later known-record/marker assertion is an additional behavior check, not the first store-safety guard. Running old code is application rollback; it is not data restoration.

### B. Backup and fresh-target restoration

Separately, BK creates and records a deterministic synthetic source manifest, makes a consistent backup and restores it into a new owned destination directory:

1. Reuse the H4 SQL fixture and literal earlier-data expectations: cases10/20, suite30, run40, result50 and canonical, multiline, raw and ambiguous Bug descriptions. Add an identifiable synthetic H5 marker if needed. Record source schema/version, complete expected rows/IDs/source links, relevant sequences/counts and integrity/foreign-key expectations **before** backup. Expected values must not be generated from the restored target.
2. Quiesce the source writer, exclusively allocate a new owned backup directory, create a consistent backup there, record its digest and manifest identity, and retain the original safe source and backup. Refuse an existing destination directory/full SQLite file set before the backup API can replace anything. A backup filename or file alone is insufficient evidence.
3. Verify backup/manifest integrity, exclusively allocate a separate new restore directory, restore there and compare the logical records/invariants against the pre-recorded source manifest. Record/register the resulting store identity for safe reopening. Use logical content to assess data; WAL/checkpoint changes need not leave an active database's main-file bytes constant. An occupied directory, including companion-only contents, is a denied target and remains unchanged.
4. Preflight the existing restored store's identity and compatible schema before writable app/db import, then start the actual operational app on that target and perform one specified allowed operation, such as a valid Bug update. Check the returned and persisted resource, unchanged origin/other records and expected state transition. Confirm the original safe copy and retained backup were not modified by the restored application's operation. Close handles and record scoped cleanup/retention.

MR provides executable steps and tests. BK may author independent expected-data assertions and evidence tooling, but remains a non-author of the recovery procedure. Send procedure fixes to MR; if BK coauthors a changed recovery portion, identify it and arrange another non-author executor for that portion. No new fault injection, counterexample or browser screenshot is needed merely to produce evidence.

## Ownership, review and order

| Person / task | Substantive work | Different reviewer / independent check |
| --- | --- | --- |
| EM / [#44](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/44) | Scope, trust/compatibility and objective decision; independent review/check of MR tooling; exact integrations, release identity/readiness package, tag and final evidence index. | MR reviews this plan, then the later concrete release-readiness package. The latter concerns a new artifact and actual observations. |
| MR / [#45](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/45) | First review EM's plan; implement minimal managed runner/snapshot/restore support, tests, artifact retention and short executable runbook. Share actual signatures/commands with MK/BK early. | EM reviews code and reproduces relevant path/process/data checks. BK later executes the accepted procedure independently. |
| MK / [#46](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/46) | Retained acceptance journey, focused exploration, allowed/denied rule, configuration/dependency inspection and predeclared operational observation. | BK reviews the acceptance/readiness artifact; MK later checks BK's recovery evidence against expected data and exact version identities. |
| BK / [#47](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/47) | Independent assertions/checklist now; actual rollback/return and separate fresh-target restore after the operational tag exists; interpreted recovery evidence. | MK reviews actual recovery evidence. BK also independently reviews MK's acceptance/observation. |

Start branches from updated main after the plan is accepted: `codex/mr-h5-recovery-tooling`, `codex/mk-h5-acceptance`, `codex/bk-h5-recovery-evidence`. MK/BK can prepare expected cases while MR reviews the plan; execution that depends on MR's interface waits for that interface. Each owner opens their own-account PR, records actual verification and responds on that branch. EM integrates only after review/required CI and no unresolved findings.

Release sequence: accepted plan -> reviewed tooling and acceptance/observation -> exact candidate CI and MR's release-readiness review -> EM's annotated operational tag/release -> BK's actual non-author recovery -> MK's recovery-evidence review -> consolidated final H5 index. Do not close H5 at publication alone. Evidence after publication may live in later commits linked to the unchanged release; never move the tag to make results appear contemporaneous.

## Evidence and completion

### MR review findings addressed in this proposal

MR [requested two changes](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48#pullrequestreview-6203275066) at `46f385b7c7f4a8d827935a74642da56860b3c0d2`. EM independently inspected `server/db.js`, `server/migrations.js`, `server/app.js` and the installed driver constructor: current app import can create a missing database, accept version0 for migration and seed records. The revised proposal therefore separates fixture creation and requires pre-write existing-store identity/schema validation, with unchanged-path/data denied cases. The [SQLite WAL guidance](https://www.sqlite.org/wal.html#the_wal_file) also confirms companion files belong to the store; backup/restore now reserve a new directory and deny occupied/companion-only destinations. These are source/document checks and corrected design criteria, not executed recovery guarantees. MR subsequently approved the criteria in the re-review linked above; current executable evidence and remaining findings belong in the index.

Each owned record includes tested SHA, actual environment, exact commands/exits/inputs, expected versus actual, original bounded outputs, review URL/reviewed SHA and concise interpretation/limits. Capture per-person actual contribution, independent review and relevant reproduction/explanation without inferring unaided/manual actions. AI assistance is permitted and occupies no team role. Raw command logs/JSON/manifests are sufficient; save a screenshot only when a new visual finding needs it. Publish synthetic/redacted evidence, never personal paths/data or secrets; retain originals privately when normalizing public captures.

Use `docs/evidence/h5-mr-recovery-tooling.md`, `h5-mk-acceptance.md`, `h5-bk-recovery.md` and EM's later release/integration record, linked from [H5.md](../evidence/H5.md). Absent future records remain pending, not broken evidence links. Include the exact assessed checkpoint, release URL/tag/object/peeled SHA, artifact/lock/config/build identities, ordinary CI, retained versions, commands/observations and non-author execution.

Reuse [H3 sensitivity evidence](../evidence/h3-bk-sensitivity.md) to explain why an ordinary failing relevant check blocks release: retained clean/fault/restored outcomes are historical evidence, not a new H5 injection or an assessed fault. Keep native SQLite, lint, tests, build and smoke in ordinary CI. H4's last integrated CI passed 124 client +106 server checks; H5 counts/results must be recorded from their actual runs and not copied forward as new execution.

H5 remains incomplete until all five lecturer acceptance items have actual linked results, including both recovery demonstrations and independent human checks. Prerequisite completion, Moodle submission and instructor grading are not established by this plan. Submit one repository link only after the actual evidence is ready.

Record one real observed issue/limitation and its response in the recovery record. A prospective H6 candidate is user-visible release identity diagnostics, since current health only reports `ok`; reassess against the actual operational release and observations before opening the new H6 request. Do not implement H6 now or retire/delete retained H5 artifacts, backups, history or test data in this phase.
