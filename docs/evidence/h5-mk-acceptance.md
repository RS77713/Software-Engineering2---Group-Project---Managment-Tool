# H5 retained Bug acceptance

The provisional managed candidate passed the retained acceptance journey on 2026-12-05. Codex authored and executed the harness for MK. BK's independent verification and acceptance of the integrated release candidate are pending. [Issue #46](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/46)

## Scope and source identity

- The H5 plan approved at `c61bd0cecb9ea0e9426a98a493d6349586c65923` was merged into main at `d487c6c8b2993d49007099386d1bad11d3885407`, the base of `codex/mk-h5-acceptance`. The approval supersedes the older pending wording in the plan and task. Issue #46 had zero comments when read. [Accepted plan](../h5/release-recovery-plan.md) · [Lecturer brief](../h5/lecturer-brief.md) · [MR approval](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/48#pullrequestreview-6203393107)
- Acceptance harness SHA `96a0eda1f3caf29e98ecb54f66b1dcf002e7b0a8`. Tested artifact and MR dependency SHA **`204b9f0e51463a5be7a565df65642c61bf6c6487`**, checked out clean and built separately. This was the open PR #49 head. MR's own author-side rehearsal cites implementation SHA `aea2752eb939dda99a2892187a885b0d2cbf2e17`. The acceptance branch imports the real runner from the built candidate supplied to the harness. [MR handoff](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/45#issuecomment-7441764488) · [MR PR #49](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/49)
- The actual backend uses `GET /api/test-runs/:id`, `POST /api/bugs`, and `GET` and `PUT /api/bugs/:id` with the `{ success, data, error }` envelope. PUT replaces the editable fields. SQLite retains the single description string, case/source foreign keys and timestamps. The runner explicitly creates a synthetic store, reopens a registered closed store, and reserves fresh directories for backup and restore. The harness uses MR's `registerArtifact`, `createStore`, `startManaged`, `inspectStore`, `backupStore` and `restoreStore` exports. [H1 Bug contract](../h1/bug-api-contract.md) · [Pinned runbook](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/204b9f0e51463a5be7a565df65642c61bf6c6487/docs/h5/runbook.md)

## Expected values and results

The H4 synthetic fixture supplies failed execution **50**, run **40** and linked case **10**. The store initialization adds marker Bug 5, so the first acceptance POST should create Bug **6**. The harness uses literal descriptions and the fixture IDs rather than the production description parser or API values to predict the result. It captures the assigned timestamps, validates their format and ordering, and compares retained timestamps exactly.

| Step | Expected | Observed |
| --- | --- | --- |
| Select source | GET run 40 contains failed result 50 for case 10 | HTTP 200 and exact expected result identity |
| Create and read | POST title `H5 synthetic missing confirmation`, Major, source result 50, initial status open. Reproduction values `Open Résumé\nSubmit the form`, `Show a confirmation` and `The form stays open`. | HTTP 201 then 200. Both resources matched, including all ten fields, case 10, result 50 and run 40. Created and updated timestamps were initially `2026-12-05T18:16:43.637Z`. |
| Complete update and read | PUT title, description, severity, status and case ID. Set Actual to `Café form stays open 🧪` and status to `in-progress`. Preserve the other two reproduction values, title, severity, ID, origin and creation time. | HTTP 200 for PUT and read. All fields matched. Updated time was `2026-12-05T18:16:43.650Z`. |
| Retained-store reopen | Restart against the same registered SQLite file and return the exact complete saved resource. | HTTP 200 from a fresh child on the registered store. Closed SQLite inspection matched the expected row and timestamps. |
| Rejected writes | Missing description and read-only source-run field each return 400. Changed linked case and forbidden `in-progress` → `closed` each return 409. | All four statuses and failure envelopes matched. Each immediate GET returned all original saved fields and both timestamps. Whole closed-store logical state before and after the batch matched, including all inspected tables, sequences, schema, integrity and FK results. |
| Restore and write | Back up the closed source. Restore to a new directory and compare the entire logical state. Open the copy, read Bug 6, change only its status to `resolved` apart from the generated update timestamp, and read it again. | Fresh backup and restore succeeded. HTTP 200 for each restored read and update. The complete logical comparison after shutdown matched the expected single-row change. The original source, backup image and backup manifest SHA-256 digests stayed equal across the restore and write. |

The physical database hash changed across the rejection batch's managed start/stop, while the logical state stayed equal. A separate GET-only lifecycle on a fresh synthetic store also changed the closed-file digest at five byte offsets, all within the first 100 bytes (27, 95, 97, 98 and 99). Its full logical state remained equal. The runner opens the app in WAL mode and seals the store in DELETE journal mode at shutdown. These observations establish rejected-write row and logical state preservation. The denied preflight probes below separately establish byte preservation. [Acceptance output](captures/mk-h5-2026-12-05/acceptance.ndjson) · [GET-only probe output](captures/mk-h5-2026-12-05/read-only-seal.ndjson) · [GET-only probe command](captures/mk-h5-2026-12-05/read-only-seal-command.txt)

## Wrong store and overwrite exploration

The allowed path was a fresh backup and a fresh restore inside the owned root. For each denial, the harness captured the directory entries and SHA-256 of every watched regular file before and after, plus the link target for the link case. It watched the store, backup, restore and registration areas and included the separately owned sentinel in the boundary probes. All before/after snapshots matched.

| Denied request | Observed |
| --- | --- |
| Reopen missing `stores/missing` | Missing registration rejected. No target appeared. |
| Reopen `stores/wrong` after substituting valid bytes from a different registered synthetic database | Closed-file digest mismatch rejected. The substituted bytes and registrations were preserved. |
| Back up to `../boundary-sentinel` | Invalid owned name rejected. The sentinel and existing data were preserved. |
| Restore to `restores/linked`, a link to a different owned store | Destination reservation failed with `EEXIST`. The link and target content were preserved. |
| Back up to the existing empty `backups/occupied` | Destination reservation failed with `EEXIST`. The directory stayed empty. |
| Restore to the existing `restores/occupied` containing only `-wal`, `-shm` and `-journal` sentinels | Destination reservation failed with `EEXIST`. All three file digests matched and the main DB remained absent. |
| Restore from a separate backup with a mismatched manifest SHA-256 | Manifest identity rejected. The requested restore directory stayed absent and the known-good backup was preserved. |

The focused sweep found no unexpected mutation during any denial. The protections exercised are local path and data integrity controls. [Per-probe inputs, errors, listings and digests](captures/mk-h5-2026-12-05/acceptance.ndjson)

## Operational observation

One managed Linux IPv4 loopback instance, PID **11995** at `127.0.0.1:37211`, reopened `stores/acceptance` under `/tmp/qa-h5-mk-acceptance-MiIgCm`. Sequential `GET /api/bugs/6` requests each checked HTTP 200 and the complete expected envelope and saved fields. The monotonic timer ran from request start through the full body read, before JSON parsing. Five recorded warmups were excluded. The build, configuration, lockfile, store and served asset fingerprints are retained in the readiness output.

| Read | ms | Correct | Read | ms | Correct |
| ---: | ---: | :---: | ---: | ---: | :---: |
| 1 | 1.648277 | yes | 11 | 1.387759 | yes |
| 2 | 1.486478 | yes | 12 | 1.370695 | yes |
| 3 | 1.412880 | yes | 13 | 1.448987 | yes |
| 4 | 1.326622 | yes | 14 | 1.487975 | yes |
| 5 | 1.380243 | yes | 15 | 2.181051 | yes |
| 6 | 1.330904 | yes | 16 | 1.687916 | yes |
| 7 | 1.534377 | yes | 17 | 1.502271 | yes |
| 8 | 1.607295 | yes | 18 | 1.539903 | yes |
| 9 | 1.364990 | yes | 19 | 1.893677 | yes |
| 10 | 1.457830 | yes | 20 | 1.524435 | yes |

**20/20 HTTP 200 and correct. Nearest-rank p95 was 1.893677 ms**, the 19th value after sorting the 20 measurements (ceiling of 0.95 × 20). Both predeclared thresholds passed. The table displays six decimal places. Original unrounded durations, five warmups, status, correctness and body for every request are retained. The result covers this local, sequential, small synthetic workload. [Raw measurement and readiness log](captures/mk-h5-2026-12-05/acceptance.ndjson)

## Environment, commands and supporting outputs

Linux 7.0.0-44-generic x86_64 on an Intel Core i5-4300M, Node **v24.22.1**, npm **11.19.1**, native SQLite **3.53.4**. Candidate setup used a detached worktree and a new `npm ci`. The acceptance command ran from the MK worktree. The remaining Node/npm checks ran from the detached candidate. [Environment](captures/mk-h5-2026-12-05/execution-environment.txt) · [Exact command/exit log](captures/mk-h5-2026-12-05/command-exits.txt)

| Command | Exit | Actual result and raw output |
| --- | ---: | --- |
| `npm ci` | 0 | Installed 201 packages. [Setup](captures/mk-h5-2026-12-05/setup.txt) |
| `npm run verify:sqlite` | 0 | Native write/read passed. [Setup](captures/mk-h5-2026-12-05/setup.txt) |
| `npm run build` | 0 | 59 modules transformed. [Setup](captures/mk-h5-2026-12-05/setup.txt) |
| `node scripts/verify-h5-acceptance.mjs /tmp/qa-h5-mk-acceptance-MiIgCm 204b9f0e51463a5be7a565df65642c61bf6c6487` | 0 | Journey, seven path/store denials, fresh restore and timing assertions passed. [Acceptance](captures/mk-h5-2026-12-05/acceptance.ndjson) |
| `node node_modules/vitest/vitest.mjs run --root client src/pages/BugEditor.test.jsx src/pages/BugWorkflow.test.jsx src/pages/BugSourceAssurance.test.jsx src/api/bugs.test.js` | 0 | 84 passed in 4 files, 0 failed or skipped. [Focused client](captures/mk-h5-2026-12-05/focused-client.txt) |
| `node --test server/test/bugs.test.js server/test/h4-bug-contract.test.js server/test/h4-bug-compatibility.test.js server/test/h4-sequences.test.js server/test/h5-recovery.test.js` | 0 | 47 passed, 0 failed or skipped. [Focused backend](captures/mk-h5-2026-12-05/focused-backend.txt) |
| `npm test` | 0 | 124 client tests across 13 files and 111 server tests passed, 0 failed or skipped. [Full suites](captures/mk-h5-2026-12-05/tests.txt) |
| `npm run lint` | 0 | 0 warnings, 0 errors. [Lint](captures/mk-h5-2026-12-05/lint.txt) |
| `npm run smoke:h2` | 0 | Seven fresh-store checks passed. [H2 smoke](captures/mk-h5-2026-12-05/smoke.txt) |
| `npm audit --json` | 0 | 0 reported advisories. [Full audit](captures/mk-h5-2026-12-05/audit-full.json) |
| `npm audit --omit=dev --json` | 0 | 0 reported advisories. [Production audit](captures/mk-h5-2026-12-05/audit-production.json) |
| `node --input-type=module - "$root"` with the captured probe input | 0 | GET-only lifecycle isolated a digest change with the logical state intact. [Command](captures/mk-h5-2026-12-05/read-only-seal-command.txt) · [Output](captures/mk-h5-2026-12-05/read-only-seal.ndjson) |

The dependency diff from updated main to the MR head left the lockfile, package manifests, npm and Vite config, and CI workflow unchanged. MR's matching full and production audit outputs at the PR head also reported zero advisories. The changed runner configuration was exercised through the registered candidate's loopback listener, served build fingerprints, closed-store preflight and shutdown acknowledgements. Audit results describe the registry snapshot at execution time. [MR checks and audit evidence](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/204b9f0e51463a5be7a565df65642c61bf6c6487/docs/evidence/h5-mr-recovery-tooling.md)

## Reproduction and limits

Follow the pinned runner's build instructions for a fresh named environment and a clean candidate at the desired full SHA. Leave candidate registration and the journey's store creation to the harness, then run `node scripts/verify-h5-acceptance.mjs "$root" "$sha"` from the acceptance checkout. Save output in a fresh capture directory. The disposable worktree and synthetic stores from this run were left locally for inspection.

H2/H3 transport and draft recovery tests and H4 editor tests were rerun as client regressions. The prior H4 Chrome check at `f063911fdb8c25c31affed7f6fe44b655be1d946` covers the separate fields, old raw/ambiguous descriptions and browser save/reopen. The new managed journey covers API and SQLite behavior. Keyboard, focus, layout and uncertain browser transport recovery are outside that new journey. The historical H4 browser capture was reused without rerunning its in-place harness. [H2 client evidence](h2-mk-client.md) · [H3 client evidence](h3-mk-client.md) · [H4 editor evidence](h4-mk-editor.md)

PR #49 remained open at the tested SHA and the operational release was unavailable when checked. These results are provisional. Release-candidate verification and BK's independent review remain outstanding. The separate H4 application rollback and return and independent data restoration are tracked under #47. [Release coordination](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/44) · [BK recovery task](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/47)
