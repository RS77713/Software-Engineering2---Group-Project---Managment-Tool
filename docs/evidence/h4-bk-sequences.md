# H4 bounded Bug operation sequences — BK

Date: 5 December 2026. Issue [#37](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/37), under [H4 issue #32](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32). Branch: `codex/bk-h4-sequences`.

## Independent model and inputs

The independent oracle and deterministic generator are in [`server/test/h4-sequence-model.js`](../../server/test/h4-sequence-model.js); the executable adapter comparison is in [`server/test/h4-sequences.test.js`](../../server/test/h4-sequences.test.js). The oracle encodes the accepted transition table literally and imports no production transition map or validator. It enumerates lengths 0–3 for each initial source-linked Bug status, with operations in a stable order: request `open`, `in-progress`, `resolved`, `closed`; submit an invalid empty title; submit an invalid empty description.

Each operation is a complete editable-field update containing title, description, severity, status, and `testCaseId: 10`. Status operations change only status. Invalid-field operations keep the current valid status and all other valid values, so rejection has one intended cause. The fixture is synthetic and source-linked: result `50`, case `10`, run `40`; each initial status is reset directly by the shared test adapter. The four starting statuses each produce 259 sequences (length counts 1, 6, 36, 216) and 726 operations. Total per adapter: **1,036 sequences / 2,904 attempted operations**.

The accepted oracle permits same-status updates and the plan's documented edges. A successful response and subsequent read must have the requested editable values and retain Bug ID, case, source result, source run and creation time; the check deliberately does not require successful `updatedAt` values to match across adapters. Forbidden status changes expect 409; invalid title/description expect 400. Every rejection must preserve the complete read record, including both timestamps.

## Actual run

Tested source SHA: [`a822e085a92e0578bd90398af1e5789c548d0aa4`](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/a822e085a92e0578bd90398af1e5789c548d0aa4), based on MR's adapter integration at [`152b27a6d9212151e9cdc8fc57aadbdb6b1c221a`](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/152b27a6d9212151e9cdc8fc57aadbdb6b1c221a). This was a separate disposable checkout on macOS 27.0.1, Darwin arm64, Node v24.20.0, npm 11.19.1. `npm ci` installed 200 packages, audited 203 and reported zero vulnerabilities. npm emitted an environment warning for the unsupported `global-ignore-file` config; the repo-pinned npm was run with `npx npm@11.19.1`.

| Command | Expected | Actual |
| --- | --- | --- |
| `node --test server/test/h4-sequences.test.js` | Generate the exact budget; compare every step to both adapters | Exit 0; 7/7 tests passed. Each adapter executed 1,036 sequences / 2,904 operations: 1,193 accepted, 743 forbidden-transition rejections, 968 validation rejections; no oracle mismatch. |
| `node --test server/test/h4-sequences.test.js server/test/h4-bug-contract.test.js` | Repeat the bounded checks alongside the shared adapter contract | Exit 0; 17/17 tests passed, including each adapter's five contract checks and the full sequence budget. Same result counts; no counterexample. |
| `node scripts/verify-sqlite.mjs` | Confirm the native SQLite binding can write and read | Exit 0; SQLite 3.53.4, `better-sqlite3` Darwin arm64 binding, write/read passed. |

Exact environment and command output are retained in [`captures/bk-h4-2026-12-05`](captures/bk-h4-2026-12-05/). The machine's default npm 12.0.2 did not satisfy the repository's npm 11.19.1 engine pin, so the first `npm ci` exited 1 with `EBADENGINE`; the retry with npm 11.19.1 succeeded. No dependency or lockfile change was made.

## Scope and limits

The production adapter calls the production Bug domain functions against an in-memory SQLite fixture. The second adapter is an in-memory contract fake. Both executed the same inputs and had the same acceptance/rejection counts. This check directly establishes those bounded domain/storage-function outcomes and stored-row comparisons. It does **not** establish HTTP response translation, browser behavior, a file-backed database reopened by a new process, migration of production data, or behavior beyond sequences of length three. MR's separate [HTTP/file-backed compatibility evidence](h4-mr-contract-integration.md) covers a different boundary and is not reported as this run's result. The generator is deterministic, uses no random seed, includes no standalone-case operations and makes no lifecycle mutation experiment.

## Reviews and publication

BK reviewed MK's corrected feature PR #40 at `988f950b8479f7a69b91d9d8cdd0119ad1136ff3`: [approved review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/40#pullrequestreview-6202599689). Findings: the ambiguous-description error now provides only available guidance in the canonical editor, while legacy conversion retains its available return action; source/case identity, complete updates and the existing uncertain-save behavior remain compatible. The targeted test and evidence were inspected, and the PR's [`verify` CI check](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47511941416/job/145648997092) was green. No remaining issue was found. This review relied on the submitted browser record rather than claiming a new browser session.

The BK evidence is published in [PR #41](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/41), authored by account `bkuvshinnikov`; MK (`DizzyWaters`) is the requested reviewer. The PR remains open and unmerged.
