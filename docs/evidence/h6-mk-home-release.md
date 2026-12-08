# H6 Home release identity — MK

[Issue #58 and endpoint contract](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/58) assigns Home and its client regression to MK, with MR reviewing. The server implementation used for the integration check is [MR's PR #59](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/59).

| Identity | Exact source |
| --- | --- |
| Feature branch base, fast-forwarded main | `eae8122afdc7a08fd77d34ab8326389dd7b3df4f` |
| Tested client implementation | `0f3fce0a2640960ae4e32a63c4b555a834c93e8b` |
| Tested client tree, recorded before verification and matched after commit | `503ee1e18c4ef914fbe7cb3525f95908a0a3a773` |
| H6 managed server | `a8df918a7be762ffb3fee1edf926164daebdae96` |
| H5 compatibility server, peeled `v1.0.0` | `4b412b36b35e28e7d37cd309573d8341ae3a9874` |

Home reads `GET /api/release-info` independently of `GET /api/health`. It displays the full commit from an HTTP 200 success envelope with `error: null` and a string of 40 lowercase hex digits. Unknown or invalid results and request failures display exactly `Release identity unavailable`. The client cancels its release request when leaving Home. The existing health request and routing continue to work independently.

## Client verification

Agent-executed on 2026-12-07 in Linux 7.0.0-44-generic x86_64 with Node v24.22.1, npm 11.19.1, Vitest 5.0.3 and SQLite 3.53.4. The existing workspace dependencies were used for a preliminary focused check (15 passed, exit 0, Vitest 5.0.0). The recorded verification below followed a successful lockfile install. The full regression, build and browser check ran from the client tree listed above. A focused rerun also verified the exact committed SHA.

| Command | Exit and actual result | Capture |
| --- | --- | --- |
| `npm ci --no-progress` | 0. Installed 201 packages. | [Preparation](captures/mk-h6-2026-12-07/artifact-preparation.txt) |
| `npm test -w client -- src/App.test.jsx` | 0. 15 passed, 0 failed, including the rerun at the committed SHA. | [Focused](captures/mk-h6-2026-12-07/focused.txt), [committed rerun](captures/mk-h6-2026-12-07/focused-commit.txt) |
| `npm test` | 0. Client 137 passed, server 115 passed, 0 failed. The existing synthetic SQLite negative-test stack appears in the server output. | [Full regression](captures/mk-h6-2026-12-07/regression.txt) |
| `npm run lint` and `npm run build` | 0 each. Client lint and Vite production build passed. | [Lint](captures/mk-h6-2026-12-07/lint.txt), [build](captures/mk-h6-2026-12-07/build.txt) |
| `npm run verify:sqlite` and `npm run smoke:h2` | 0 each. Native write/read and existing real HTTP smoke passed. | [SQLite](captures/mk-h6-2026-12-07/sqlite.txt), [smoke](captures/mk-h6-2026-12-07/smoke.txt) |
| `git diff --check` and `git diff --cached --check` | 0 each for the implementation. | [Command and exit ledger](captures/mk-h6-2026-12-07/command-exits.txt) |

The App tests stub fetch and exercise the real Home and Dashboard routes in jsdom. They cover the exact server commit, a 404, missing response/body, malformed JSON, unsuccessful or incomplete envelopes, null and invalid commits, and a failed request on return from Dashboard with no stale SHA. They also verify that health remains visible and the existing navigation works.

## Integrated Home verification

The client production build was served through a temporary loopback Express host. It forwarded the browser's real `/api/*` reads unchanged to one **managed** server at a time. Both servers were built from separate clean detached worktrees with pinned dependencies, using each artifact's own runbook helpers and separate fresh synthetic stores. This let the same client build exercise MR's server and the real H5 server while keeping the server worktrees unmodified. Chrome 158.0.8127.36 loaded the page, clicked the Home hero link to Dashboard and used the existing Home link to return on both versions. The harness compared the visible DOM, the real browser response, the direct API payload and the registered server SHA.

| Integrated server | Actual result |
| --- | --- |
| MR's H6 candidate | Direct and browser release-info HTTP 200. The direct header was `Cache-Control: no-store`. The response and rendered Home both showed `a8df918a7be762ffb3fee1edf926164daebdae96`, matching the managed artifact registration. Health returned HTTP 200 and showed `ok` on Home. |
| Tagged H5 | Direct and browser release-info HTTP 404. Home displayed exactly `Release identity unavailable` and kept health `ok`. Dashboard and return navigation passed. |

Both managed children acknowledged shutdown with exit 0. The complete closed logical contents of each synthetic store matched its baseline. The [first browser attempt](captures/mk-h6-2026-12-07/browser-first.ndjson) exited 1 when the evidence harness tried to parse the H5 HTML 404 body as JSON. It stopped the server cleanly and captured no screenshot. The harness was corrected to record the HTML response as text and retried with fresh store names. The [successful browser record](captures/mk-h6-2026-12-07/browser.ndjson) exited 0 and contains one screenshot event. The [browser harness](captures/mk-h6-2026-12-07/browser-check.mjs), [stderr from the first attempt](captures/mk-h6-2026-12-07/browser-first.stderr), and [setup and command ledger](captures/mk-h6-2026-12-07/command-exits.txt) preserve the invocation and results. Console logs have terminal escape sequences and trailing whitespace removed where present.

[Home displaying the real running commit](captures/mk-h6-2026-12-07/home-running-commit.png) has SHA-256 `c50c8c0e5d5050ea4981e6840eb9266789fe527293e9a7ede21522b03d221e2a`.

Scope is one Linux Chrome run on IPv4 loopback with synthetic stores. The browser check paired the separately identified client build and server worktrees. It provides integration evidence for their HTTP contract. MR's server change, the eventual maintenance tag and its handover/retirement remain separately owned.
