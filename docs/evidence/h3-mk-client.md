# MK — H3 client assurance

## Current execution and source references

Updated 2026-11-29 by Codex at MK's request. Branch `codex/mk-h3-client-assurance`, PR [#27](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/27), base `main` / `d984621f45abb4c9080e15501aff52250801c687`. Freshly tested implementation commit: **`dfbf009d81f87c39fc6190c235295303fe732d74`**. Removed only redundant trailing blank lines from three historical capture files after the final base-to-head whitespace review. Subsequent evidence/publication commits change only documentation and logs; they do not change tested client code. Initial tree was clean, original branch `codex/mk-h2-bug-client` was already merged; fetched origin and reused the existing H3 branch without stashing or overwriting work.

Read approved sources before editing:

- [lecturer-brief.md](../h3/lecturer-brief.md): complete reviewer copy, especially Learning outcomes and prerequisites; Bounded scenario and minimum tasks 1–4; Roles and independent human review; AI-assisted workflow; Evidence to keep; Acceptance checklist and Failure modes.
- [verification-plan.md](../h3/verification-plan.md): Basis and bounded scope; Functional oracles and traceability F1–F8; Independent F2 description fixtures; Structural evidence and focused additions; Ownership, independent review and order; Release and feedback gate. Its starting H2 SHA is historical; latest approved main includes merged plan PR #25 and is the actual branch base.
- [issue #24](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/24) body/comments and [PR #25](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/25) description/reviews, including MR's approval of `a8c9353`; existing PR #27 description/review state. `gh ... view --json` was used after default view failed on deprecated projectCards.
- H2 creation/source navigation, BugCreatePage/BugDetailPage, BugFields, BugDrafts and Bug API transport/reconciliation tests; [H2 client evidence](h2-mk-client.md), especially validation, uncertain POST/PUT, direct review and evidence limits. Existing recovery assertions were inspected before adding cases. H1 contracts referenced by the plan remain the oracle.

Scope: `client/src/pages/BugWorkflow.test.jsx` (prior H3 additions retained), new `client/src/pages/BugSourceAssurance.test.jsx`, this evidence and captures. No production, backend, manifest or lockfile changes. Before editing, identified request-boundary assertions, refresh draft retention and stale success/failure as gaps; planned focused tests, lint/full tests/build/native/smoke and path-map fallback. No requirement ambiguity required architecture/dependency coordination.

## Independent fixtures and observed outcomes

The plan supplies fixture construction rather than separate fixture files. Both suites use literal `Steps: ${steps}\nExpected: b\nActual: c`, never production validation/serialization to calculate expected payloads. Labels/two LF separators contribute 27 code points, `b`/`c` add two, and 4,971/4,972 non-BMP emoji Steps yield **5,000/5,001**. The new suite asserts `Array.from(description).length`; the prior suite uses spread iteration. UTF-16 length is not used as the oracle.

New suite: **23 passed** with real form, draft provider, router and API modules; only global `fetch` is stubbed. This is jsdom/client transport testing, not independent browser or real-server validation. Every invalid case submits the actual form, checks the visible associated error (`aria-invalid` and `aria-describedby`), first-error focus, every raw field value and selected source link. The stub records actual API boundary calls and filters POST/PUT methods: **zero writes** for every invalid case. Cases: whitespace title, 201 emoji title, missing severity, invalid severity, whitespace Steps/Expected/Actual, and assembled 5,001 description. Invalid `Urgent` severity is an explicitly injected DOM option to exercise robustness; normal native selection does not offer it.

`request boundary: %i-code-point title and independent 5,000 description permit exactly one POST` runs for 1 and 200 emoji titles: one POST to `/api/bugs`, exact independently assembled payload, severity Major and sourceResultId 42, then saved destination. No disabled-button inference substitutes for request counts.

Source outcomes: initial loading and valid identity remain checked in `pending source load is visible and blocks the create POST until a valid source arrives` and the valid request payload tests. New `failed read and explicit pending refresh preserve all draft fields and source with zero writes` checks failed GET, explicit click, cleared error/loading/blocked submit, retained raw fields, successful refresh and zero POST/PUT. `%s source blocks actual request boundary` covers missing/deleted and passed source. `late %s %s cannot change new source %s state` has eight cases: initial read/refresh × late success/failure × new source pending/error; checks new identity, error/loading/submit state and retained original draft on return. `late refresh %s after leaving form does not affect current route or write` covers success/failure after leaving. Existing `late source response after route change cannot replace the newly selected result` additionally checks new passed-source success resolves before old failed-source success. No failing regression or production bug was found; keyed remount and effect `active` cleanup guards suffice in these cases.

## Reviewed client path map (no numerical coverage)

Code inspection by the implementation agent; BK human review is pending. Exact test names below use Vitest's parameter templates. Evidence: [focused log](captures/mk-h3-linux/focused.txt) and [full test log](captures/mk-h3-linux/tests.txt); all mapped tests passed in this run.

| Route/component/helper → branch | Actual test name(s) → evidence/result | Uncovered risk |
| --- | --- | --- |
| BugCreatePage submit → invalid fields; BugFields → error associations/focus | `request boundary: invalid %s (%#) retains every field/source and issues zero writes` (8 cases), 5,001 independent fixture above → zero POST/PUT and all fields/source retained | Native browser accessibility/screen reader behavior not established |
| BugFields serialization/code-point limits; api/bugs createBug → POST validation | `request boundary: %i-code-point title and independent 5,000 description permit exactly one POST` (2 cases); existing `validator rejects an unknown severity and counts title boundaries as Unicode code points` → independent payload/count | Not every Unicode normalization/grapheme sequence tested; contract counts code points |
| BugCreatePage source effect → pending/valid/missing/nonfailed/error | `pending source load is visible and blocks the create POST until a valid source arrives`; `%s source blocks actual request boundary`; valid payload tests → source identity, blocked writes | Malformed results non-array remains untested |
| BugCreatePage refresh → clear error/loading/success; BugDrafts → preserve fields | `failed read and explicit pending refresh preserve all draft fields and source with zero writes` → 2 reads/0 writes | Drafts remain memory-only across reload/tab closure |
| BugCreatePage keyed route and active cleanup → stale read/refresh success/failure | `late %s %s cannot change new source %s state` (8); `late refresh %s after leaving form does not affect current route or write` (2); existing `late source response after route change cannot replace the newly selected result` → current loading/error/source protected | Not all browser/network schedules; no separate Bug-ID detail-route race added |
| BugCreatePage pending lock/uncertainty/reconcile; api/bugs reconciliation | `guards repeated form events and opens confirmed saved detail with success`; `uncertainty retains original payload across candidate navigation, failed reads and explicit resubmission` → counts 1 pending POST, 1 through failed/candidate/no-match reads, 2 only after explicit retry | Helper mocks in workflow; pagination has separate API helper assertions, not browser proof; no exactly-once guarantee |
| BugDetailPage save/recovery/source reads | `uncertain PUT blocks another write until fresh detail read and retains edited draft`; `committed PUT with lost response requires explicit adoption of fresh server version`; `failed detail/source reads stay visible until an explicit refresh recovers them` → first PUT stays 1 through choices/reads, 2 only explicit overwrite Save | Last-write-wins concurrency; no persistence claim from mocks |

The full `BugWorkflow.test.jsx` recovery tests were reused unchanged in this follow-up (23 passed), including rejected 400/404/409 retention and candidate navigation. No assertions were weakened/deleted. The new transport suite does not duplicate the broad uncertainty journeys.

## Environment, executed commands and dependency status

Linux Ubuntu kernel 7.0.0-44-generic x86_64; installed Node **v24.22.1**, npm **11.19.1** selected via PATH. Global initial Node v26.12.1/npm 11.20.0 were inspected but not used for checks. Existing node_modules used; no fresh install claimed. Logs include literal commands and exit statuses in [captures/mk-h3-linux](captures/mk-h3-linux/results.json); [environment](captures/mk-h3-linux/environment.txt) records tested/base SHA.

| Executed command | Result/log |
| --- | --- |
| `node node_modules/vitest/vitest.mjs run --root client src/pages/BugSourceAssurance.test.jsx src/pages/BugWorkflow.test.jsx` | exit 0; 46 tests, 2 files; [focused](captures/mk-h3-linux/focused.txt) |
| `npm test` | exit 0; **98 client tests / 12 files**, **82 backend tests**; [tests](captures/mk-h3-linux/tests.txt) |
| `npm run lint` | exit 0; [lint](captures/mk-h3-linux/lint.txt) |
| `npm run build` | exit 0; 59 modules; [build](captures/mk-h3-linux/build.txt) |
| `npm run verify:sqlite` | exit 0; SQLite 3.53.4 native write/read; [sqlite](captures/mk-h3-linux/sqlite.txt) |
| `npm run smoke:h2` | exit 0; actual local HTTP and temporary synthetic SQLite, seven documented checks including reopen; [smoke](captures/mk-h3-linux/smoke.txt) |
| `npm ls @vitest/coverage-v8 @vitest/coverage-istanbul` | exit 1 / empty: providers absent, **not a passed test**; [provider check](captures/mk-h3-linux/coverage-provider.txt) |
| `git diff --check` | exit 0; [whitespace](captures/mk-h3-linux/diff-check.txt) |

Vitest lacks an installed structural coverage provider. No percentage is inferred from test counts. The approved plan allows the path map; adding packages would require MR coordination first. MR is **makss-rivero**, established by approved plan ownership/history and PR #25 review; dependency repair belongs to [PR #26](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/26). No package was proposed/installed, no coordination message sent or approval needed, and no dependency remediation/release acceptance is claimed.

## BK handoff and limitations

This is agent-executed evidence, not MK personal execution or independent human approval. BK (`bkuvshinnikov`) should review fixture independence, actual request counts, stale read outcomes and map gaps on PR #27. Formal reviewer request was executed with `gh api .../pulls/27/requested_reviewers` and rejected with HTTP 422: `Review cannot be requested from pull request author`. The existing PR author is BK, despite current authentication as DizzyWaters. BK is not formally assigned; a separate human review/PR ownership arrangement remains necessary. PR stays unmerged. No new browser execution occurred; H2 browser results and the historical macOS H3 run below are retained context only, not credited as this Linux run. Release, sensitivity ownership, audits and actual user/proxy feedback remain team work outside this client follow-up.

---

# Historical H3 run — macOS (retained record)

Date: 2026-11-29. Branch: `codex/mk-h3-client-assurance`. Base: current `main` at `d984621f45abb4c9080e15501aff52250801c687` (H3 plan PR #25). Tested client-source commit: `47b8e5530f39c741af781050c4743a83e7679af6`. Scope: H3 F2 validation and F8 source loading/recovery/route changes for the existing H2 Bug flow. This is focused client evidence, not the H3 release or full acceptance record.

## Requirements and expected outcomes

Read the [H3 lecturer brief](../h3/lecturer-brief.md), [H3 verification plan](../h3/verification-plan.md), [H1 client contract](../h1/client-behaviour.md), and [Bug API contract](../h1/bug-api-contract.md). The independent expected outcomes are:

- F2: form descriptions serialize as `Steps: <trimmed steps>\nExpected: <trimmed expected>\nActual: <trimmed actual>`. The labels and two LF characters contribute 27 Unicode code points; with one code point each for Expected and Actual, 4,971 emoji Steps yields 5,000 and 4,972 yields 5,001. Exactly 5,000 is accepted; 5,001 shows a visible associated error, retains input, and causes no create call. Missing title/severity or whitespace-only reproduction fields also show associated errors, retain entered values, and cause no create call.
- F8: while the selected-source read is pending or failed, submission stays disabled; an explicit refresh may enable it only after the selected source is read and is failed. When the route changes before an old request returns, that late response must not replace the newly selected source.
- Preserve the existing H2 uncertainty/recovery assertions; these additions are not a replacement for them.

## Focused additions and results

In `client/src/pages/BugWorkflow.test.jsx`, replaced the prior size assertion that called production `descriptionFor` to derive its fixture with two independent literal-contract fixtures. Both assert code-point counts using `[...value].length`; the 5,000 fixture asserts the complete submitted `description` equals the independently assembled expected string. The 5,001 fixture checks the visible error, `aria-invalid`, `aria-describedby`, retained title/steps/expected/actual values, and zero calls to mocked `createBug`.

Added field cases for blank/whitespace title, severity, Steps, Expected, and Actual. Each asserts the visible error is associated with the relevant input, raw draft values remain, and `createBug` was never invoked. The pure validator also rejects unknown severity and verifies 200/201-code-point Unicode title behavior. The native severity select cannot emit an arbitrary invalid option through ordinary user selection; the unknown-enum case is therefore a validator check, while the reachable missing-selection case gets the full visible UI/no-write assertions.

Added source-read cases for visible loading/disabled submit, a failed source request followed by explicit `Refresh source`, and a late failed-source response after navigation to a different result that has already loaded as passed. The latter verifies the passed source remains visible, submit stays disabled, and no create call occurs. Extended the existing Bug detail failed-read test so that both a failed source read and the successful recovery require an explicit “Refresh saved details (keep draft)” action.

Existing workflow checks remain in the same file and still run: successful submit/payload mapping, one POST under repeated pending submits, 400/404/409 draft retention, uncertain POST failed-read and explicit retry paths, candidate navigation retaining draft, uncertain PUT blocking/recovery, and commit-before-lost-PUT explicit adoption. The client suite passed with 75 tests in 11 files; the focused workflow file passed with 23 tests. Client lint passed without warnings after removing an obsolete import. Raw command outputs and environment are linked below.

The component suite mocks `createBug` and source APIs. Therefore “zero POST” here means zero invocation of the client create operation in the tested UI paths, not a live-server/network observation. H2's real browser/API/SQLite journey remains separate evidence.

## Reviewed client path map

No coverage percentage is claimed. The repository has Vitest 5.0 but no installed `@vitest/coverage-v8` or Istanbul provider at this base. H3 explicitly allows a reviewed path map if coverage tooling is unavailable. I read the implementation and mapped each changed decision to its trigger/assertion:

| Source decision/path | Triggering assertion in `BugWorkflow.test.jsx` | Remaining untested alternative and reason |
| --- | --- | --- |
| `BugCreatePage.jsx:20-30`: source loading, missing result/rejected read, explicit refresh dependency, and the effect cleanup `active` guard | `pending source load is visible and blocks the create POST until a valid source arrives`; `failed source read stays blocked until explicit Refresh source succeeds`; existing `missing source prevents submission and offers refresh`; `late source response after route change cannot replace the newly selected result` | Malformed non-array `run.results` is not separately injected at this UI boundary; the API decoder/schema and ordinary missing-result path cover neighboring behavior, and this malformed object case has low value compared with the route-race path. |
| `BugCreatePage.jsx:34-42`, `74-76`: source eligibility, form validation/focus, disabled states, trimmed payload and result ID mapping | 5,000/5,001 independent fixtures; parameterized invalid-field visible-error/draft/no-create cases; existing successful payload and repeated-pending-submit assertions | A maliciously constructed client state with an unknown severity is tested at the pure validator; the rendered native select does not offer unknown values, so it is not represented as a reachable user interaction. Server-side invalid payload outcomes are separately tested in backend H3 evidence. |
| `BugCreatePage.jsx:47-63`, `78-86`: definitive rejection versus uncertain create, reconciliation read failure, explicit identification/resubmission | Existing `preserves rejected draft on 400/404/409...` and `uncertainty retains original payload across candidate navigation, failed reads and explicit resubmission` tests | These existing tests remain mocked UI tests and do not prove persistence or exactly-once behavior; real H2 browser/API evidence covers selected end-to-end outcomes. |
| `BugDetailPage.jsx:18-44`: keyed read effect, stale-read cleanup, loading/error and source fetch after Bug fetch | Extended `failed detail/source reads stay visible until an explicit refresh recovers them`; existing failed initial detail/source visibility checks | A late Bug-detail GET after switching between Bug IDs is not added in this task; the requested selected-source route race is covered on the create flow. |
| `BugDetailPage.jsx:45-73`: blocked uncertain update and explicit refresh/adopt/overwrite choices | Existing `uncertain PUT blocks another write until fresh detail read and retains edited draft` and `committed PUT with lost response requires explicit adoption of fresh server version` | The fresh H3 additions do not add another uncertain-PUT scenario, avoiding duplication of the existing recovery assertions. |
| `BugFields.jsx:4-25`: Unicode-code-point validation and visible error associations | Independent serialized 5,000/5,001 UI fixtures; invalid-field matrix; title Unicode boundaries and unknown severity validator assertion | Browser/screen-reader accessibility beyond these DOM associations and the existing bounded H2 keyboard observation is outside this focused client note. |

## Dependency coordination and limits

No manifest or lockfile changes were needed. `npm ls @vitest/coverage-v8` showed the provider absent. I chose the plan's reviewed path-map fallback rather than adding a coverage package, so this client branch does not overlap MR's shared dependency/lockfile repair work in [PR #26](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/26). Dependency changes remain with MR's review; this note makes no dependency remediation claim.

These results do not measure production branch coverage, exercise browser-to-server persistence, prove all route-change races, or establish early-release readiness. H3's backend structural work, sensitivity challenge, shared dependency disposition, combined CI/release decision, and human/proxy feedback remain separately owned.

## Reproduction

Base checkout: `d984621f45abb4c9080e15501aff52250801c687`. Environment: macOS Darwin arm64, Node `v24.20.0`, pinned npm `11.19.1`; the installed global npm 12.0.2 was not used for project commands. Fresh `npm ci` added 202 packages. No dependency files were changed.

- `node node_modules/vitest/vitest.mjs run --root client src/pages/BugWorkflow.test.jsx` — 23 passed.
- `node /Users/boriskuvshinnikov/.npm/_npx/ae109337638209d1/node_modules/npm/bin/npm-cli.js run test -w client` — 75 passed across 11 files.
- `node /Users/boriskuvshinnikov/.npm/_npx/ae109337638209d1/node_modules/npm/bin/npm-cli.js run lint -w client` — passed without warnings.

See [`captures/mk-2026-11-29-h3-client/`](captures/mk-2026-11-29-h3-client/) for fresh install output, tested/base SHA and environment, focused/client test outputs, lint, and whitespace check. The 23-test focused file and 75-test client suite were rerun after committing the client test changes at `47b8e5530f39c741af781050c4743a83e7679af6`. This artifact is submitted for BK's substantive review; it is not merged.
