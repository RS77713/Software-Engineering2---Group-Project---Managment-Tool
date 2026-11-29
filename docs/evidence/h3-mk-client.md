# MK — H3 client assurance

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
