# H3 backend assurance and dependency repair

Date: 29 November 2026. Owner: MR (`makss-rivero`). Reviewer: EM (`RS77713`).

- Work items: [dependency gate #11][dependency] and [H3 coordination #24][h3].
- Branch: `codex/mr-h3-backend-assurance`.
- Starting `main`: `d984621f45abb4c9080e15501aff52250801c687`, which includes the reviewed H3 plan.
- Tested repair and tests: [`54be7ca82e1b5a34572d836cd8706d1afa888537`][tested]. This evidence is added in a separate documentation commit.

The compatible dependency repair cleared the records reported in both dated npm audits. The clean install, 149 client/server tests and seven-scenario API smoke passed. The two added HTTP checks cover the planned literal Unicode boundary and ordinary compressed JSON. EM's review and BK's independent verification remain pending for the release decision.

## Dependency graph and disposition for issue #11

| Audit on 29 November 2026 | Starting lockfile | Repaired lockfile |
| --- | --- | --- |
| `npm audit --json` | Exit 1, 10 affected package records (3 moderate, 4 high, 3 critical). [Before][full-before] | Exit 0, 0 reported. [After][full-after] |
| `npm audit --omit=dev --json` | Exit 1, 3 records (1 moderate, 1 high, 1 critical). [Before][prod-before] | Exit 0, 0 reported. [After][prod-after] |

These are counts of affected package records from the npm advisory service. Parent records such as `concurrently` and `vitest` include findings in their dependencies. The original H1 audit records and baseline tag remain the historical comparison. [Audit commands, UTC times, lock hashes and exits][verification]

| Resolved path | Version change | Use in this repository |
| --- | --- | --- |
| Express → `body-parser` | `1.20.8` → `1.20.9` | `express.json()` reads request bodies on the Bug and inherited routes. The normal gzip JSON check and existing JSON error-envelope tests traverse this boundary. |
| Express → `proxy-addr` | `2.0.7` → `2.0.8` | Express resolves request addresses with this dependency. The application keeps Express's default `trust proxy` setting and has no application-defined proxy trust rule. |
| Express / `body-parser` → `qs` | `6.16.0` → `6.16.2` | Both the Express query parser and `body-parser` depend on `qs`. The application reaches it through these dependencies. |
| `concurrently` → `shell-quote` | `9.2.4` → `9.2.5`, `1.9.0` → `1.12.0` | The root development script launches fixed commands via `concurrently`. A two-command local probe checked the updated launcher. |
| `vitest` → `@vitest/mocker` | Both `5.0.0` → `5.0.3` | The client regression suite uses Vitest and its mocks. |
| `vite` | `8.3.0` → `8.3.3` | The client uses Vite for development and production builds. The patch requires a compatible Rolldown update, including its optional platform bindings. |
| Vite / PostCSS and jsdom / `css-tree` → `source-map-js` | `1.2.1` → `1.2.4` | The package comes through the client tooling graph. |
| jsdom → `undici` | `7.29.1` → `7.30.2` | This npm package is in the client test environment. Node's built-in networking implementation has its own version. |

The [installed dependency tree][paths] corroborates the resolved paths. Production requests and the development tools have different entry points. The source inspection establishes where the packages enter those paths. It does not assess exploitability in other operating environments.

The automatic audit repair evaluated in a scratch copy selected Vite 8.4.0 and Vitest 5.1.2. The focused repair uses their patched 8.3.3 and 5.0.3 releases to stay on the existing minor series. It also raises the `concurrently` floor to 9.2.5. npm resolved the lock with compatible transitive fixes, including the Vite/Rolldown platform family and the Vitest helpers required by the patched parents. The [resolution commands][verification] and [version delta][resolution] record the shared lockfile change.

There was no open competing manifest or lockfile PR when this started. The lockfile and three tooling floors are reviewed together here. Any later client coverage-provider change can use a provider matching the reviewed Vitest version and verify the combined lockfile.

**Proposed disposition.** The repaired lock has zero npm advisory records at this capture date. Keep the documented IPv4 loopback launcher and synthetic-data scope for this candidate. Issue #11 remains the team decision point for reviewing the repair, reproducing the audits and checks on BK's independent environment, and recording the accepted release trust boundary. The audit covers the locked npm dependency tree at the time of the report. Authentication, public or shared exposure, platform-specific testing and the Node runtime itself require separate assessment.

## Backend checks against the H3 expected outcomes

The [H3 verification plan](../h3/verification-plan.md#functional-oracles-and-traceability), [H1 API contract](../h1/bug-api-contract.md) and [architecture criteria](../h1/architecture-decision.md#verification-expectations-and-traceability) define the expected outcomes. The [Bug API checks][api-tests] use real Express requests and temporary synthetic SQLite, a literal lifecycle table and independent state reads. The [migration checks][migration-tests] use an independent earlier-schema fixture. The following observations are from the passing focused run.

| Plan case | Expected outcome | Executed backend evidence and boundary |
| --- | --- | --- |
| F1 / R1 | Explicit creation returns 201, derives case/run from the selected failed result and persists one resource. | `source creation uses result identity and derives the case/run, with no implicit creation or deduplication` checks two distinct results of the same case and reads saved identity. `standalone creation trims text, retains internal whitespace, allows duplicates and persists` reads the saved row on a reopened connection. Opening the form is a client check. |
| F2 / R2 | A trimmed one-code-point title is valid. A 5,000-code-point description is valid. Bad or missing fields and a 5,001-code-point description return 400 with unchanged state. | `creation rejects missing, mistyped, read-only and unknown fields with no writes` checks severity and other invalid direct payloads against a snapshot. `Unicode code-point boundaries include non-BMP characters and embedded NUL` checks 200/201 and 5,000/5,001. The added literal-payload check verifies the exact accepted description through create and detail, then compares all rows after the 400. Blank reproduction controls and zero browser POSTs are part of the client evidence. |
| F3 / R3 | Missing source is 404, a nonfailed result is 409, and an inconsistent explicit case is 400. A valid Bug's retained origin survives source edits. | `missing, mismatched and no-longer-failed sources reject without insertion` covers outcomes and zero rows. `write transaction observes another writer changing or deleting the source before validation` checks the two source changes with a second SQLite writer. `source identity remains immutable across PUT and later outcome/notes edits` preserves identity and permits later edits to the source outcome. |
| F4 / R4 | Fresh list/detail reads can recover a later-page saved candidate without altering persisted state. Valid intentional duplicate requests remain distinct. | `list filters, deterministic sorting and pagination support later-page reconciliation without writes` locates the older result on page 2, checks the resource and compares table snapshots. The source creation test establishes distinct IDs for repeated valid POSTs. Browser request suppression, draft retention and explicit retry choices remain client/integration claims. |
| F5 / R5 | Permitted and same-state changes persist. A missing required PUT field returns 400, and a forbidden transition returns 409. Rejected updates preserve all fields/timestamps and Bug edits leave inherited states alone. | `every lifecycle edge validates the stored state and failed edits preserve all fields and timestamps` uses a separately written 4×4 expected transition matrix and before/after resource reads. `complete PUT requires all fields, prohibits source/read-only fields and clears omitted standalone links` checks missing fields and rejected edits against the original resource. The uncertain PUT recovery UI remains a client check. |
| F6 / R6 | Retained suite deletion returns 409 atomically for open or closed Bugs. SQLite preserves the referenced result/run even through direct deletion. Unreferenced deletion retains inherited behaviour. | `source retention blocks suite/run/result deletion atomically, including after closure` checks two statuses, direct FK rejection and unchanged snapshots. `unreferenced suite deletion and standalone test-case unlink retain inherited behaviour` verifies cascading and a null standalone link with timestamps unchanged. The unrelated suite failure test preserves the 500 distinction. |
| F7 / R7 | An earlier schema upgrades atomically without changing earlier records or identifiers. Reopening is safe, and version/DDL failures stop startup without changing original data. | `a consistent earlier-data copy upgrades without changing inherited rows, IDs, schema or sequences`, fresh/repeat startup, injected DDL failure rollback and unsupported-version tests passed. The earlier database is a synthetic copy from the baseline schema. |
| F8 / R8 | Source/API failures supply the correct error for a client to display. | F3 and `detail IDs are strict decimal safe integers; unsupported operations do not delete or modify` exercise 400/404/409 responses. Loading, focus, navigation, error association and refresh are client criteria. This run supplies the response side of the boundary. |

### Why these two checks were added

The original focused suite passed 22 tests. It checked the upper limits with repeated characters. The added `one-code-point title and literal 5000-code-point description survive the API round trip` case uses the H1 labels, two LF separators and the independently sized Steps field in the H3 plan. The labels, separators and literal `b`/`c` values use 29 code points. The 4,971/4,972 repeated non-BMP Steps characters therefore produce 5,000/5,001. The accepted payload and one-code-point title were read back exactly. The longer payload returned 400, and the before/after snapshots matched.

The parser upgrade needed an ordinary compressed request regression in addition to the existing JSON, media and payload-size errors. `a valid gzip JSON request saves one Bug with its derived source identity` posts valid gzip JSON through the real middleware. It observed 201, one Bug, source/case/run IDs `50/10/40`, a matching detail response and unchanged inherited data.

## Branch evidence and an uncovered path

The focused Bug and migration files passed **24 tests** at the tested SHA. Node's default filename exclusion omitted `server/routes/test-cases.js`. The recorded command selects the relevant server modules and excludes the actual `server/test/` subtree so the router's measured branches appear. [Coverage report][coverage] · [LCOV counters][lcov]

| Selected source file | Taken / measured branches | Lines hit / measured |
| --- | ---: | ---: |
| `server/bugs.js` | 97 / 98 | 167 / 167 |
| `server/routes/bugs.js` | 26 / 27 | 43 / 43 |
| `server/routes/suites.js` | 12 / 12 | 58 / 257 |
| `server/routes/test-cases.js` | 9 / 11 | 121 / 463 |
| `server/migrations.js` | 4 / 4 | 20 / 20 |
| `server/db.js` | 2 / 4 | 81 / 81 |
| `server/app.js` | 2 / 3 | 51 / 53 |

The zero-hit branch at [`server/db.js:7`][db-path] is a material environment gap. These focused files set `TEST_DB_PATH` to retain control of their fixtures. The broader launcher regression verifies that `start:isolated` selects a new synthetic path, ignoring inherited database paths. The ordinary launcher with neither path set would open the default working file. That fallback was excluded from this check because the assessed setup uses explicit isolated storage. The result leaves default-path startup on a real working database unverified. The working database files kept the same metadata during the recorded checks.

There is also a zero-hit guard in [`server/bugs.js:97`][safe-id] for an INSERT that generates an ID outside JavaScript's safe integer range. The fixtures use small IDs. Full line coverage still leaves that rollback/error path unobserved. The suite route's branch ratio is for code reached by these inputs. The small line count shows that much of the inherited router sits outside this run.

## Clean verification record

Environment: macOS 13.7.8 x86_64, Node `v24.22.1`, npm `11.19.1`, SQLite `3.53.4` with its locked Darwin x64 prebuild. `npm ci` ran against the final repaired lock before the implementation commit and left the lock hash unchanged. The remaining checks ran against the tested SHA above. [Commands and results][verification] · [Console output][checks]

| Check | Actual result |
| --- | --- |
| `npm ci` and `npm install-scripts ls` | Exit 0 for both. 200 packages installed. No unreviewed install scripts. |
| `npm run verify:sqlite` | Exit 0. Native binding write/read passed. |
| `npm run lint` | Exit 0. Client lint passed. |
| `npm test` | Exit 0. **65 client + 84 server tests passed**. The synthetic unrelated-failure stack is emitted by the passing suite-deletion 500 test. |
| `npm run build` | Exit 0. Vite 8.3.3 built production client assets. |
| `npm run smoke:h2` | Exit 0. Seven real API/SQLite scenarios passed on IPv4 loopback, including persistence after reopening and retained-source rejection. |
| Scoped Node branch coverage | Exit 0. 24 focused tests passed. [Coverage output][coverage] |
| `concurrently` two-command probe | Both version commands exited 0. The ordinary application development listener was outside this probe. |
| `git diff --check` | Exit 0. |

Assistance was used to inspect the locked dependency graph, prepare the focused repair and tests, and run and capture the checks. This record describes that execution and its rationale. MR's personal reproduction and explanation, EM's substantive review, BK's independent environment check and the team's release decision are pending. Browser acceptance, migration on a real historical database, and the H3 sensitivity experiment are outside the measured results.

[dependency]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/11
[h3]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/24
[tested]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/54be7ca82e1b5a34572d836cd8706d1afa888537
[api-tests]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/54be7ca82e1b5a34572d836cd8706d1afa888537/server/test/bugs.test.js
[migration-tests]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/54be7ca82e1b5a34572d836cd8706d1afa888537/server/test/bugs-migration.test.js
[db-path]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/54be7ca82e1b5a34572d836cd8706d1afa888537/server/db.js#L7
[safe-id]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/54be7ca82e1b5a34572d836cd8706d1afa888537/server/bugs.js#L97
[full-before]: captures/mr-h3-2026-11-29/audit-full-before.json
[full-after]: captures/mr-h3-2026-11-29/audit-full-after.json
[prod-before]: captures/mr-h3-2026-11-29/audit-production-before.json
[prod-after]: captures/mr-h3-2026-11-29/audit-production-after.json
[paths]: captures/mr-h3-2026-11-29/installed-paths.txt
[resolution]: captures/mr-h3-2026-11-29/lockfile-changes.json
[coverage]: captures/mr-h3-2026-11-29/coverage.txt
[lcov]: captures/mr-h3-2026-11-29/branches.lcov
[verification]: captures/mr-h3-2026-11-29/verification.json
[checks]: captures/mr-h3-2026-11-29/checks.txt
