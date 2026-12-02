# H3 combined-candidate verification — BK

Date: 2026-12-01. Independent verification by BK with Codex assistance. This record reports executed checks only.

## Candidate and environment

- Tested application SHA: `fcf75decea74dd1bb80082877d93f00c5f4e3bea` (the combined candidate requested for this check; `main` at verification time).
- Fresh isolated checkout: `/private/tmp/bk-h3-integration`, detached at that SHA; no working-tree edits to application files.
- Environment: macOS 27.0.1, Darwin 27.0.0 arm64; Node `v24.20.0`; npm `11.19.1` via the cached npm CLI. Full version/OS output is in [environment.txt](captures/bk-h3-integration-2026-12-01/environment.txt).
- Install command: `npm ci` — exit 0; added 200 packages, audited 203. npm reported two vulnerabilities (one moderate, one high). No unreviewed install scripts were listed. See [npm-ci.txt](captures/bk-h3-integration-2026-12-01/npm-ci.txt) and [install-scripts.txt](captures/bk-h3-integration-2026-12-01/install-scripts.txt).

Commands below used the pinned npm 11.19.1 CLI shown in the environment capture. Raw command output and exit codes are retained in the linked captures.

## Build and verification results

| Check | Command | Actual result |
| --- | --- | --- |
| Native SQLite | `npm run verify:sqlite` | Exit 0. Native `better-sqlite3` binding loaded from `node_modules/better-sqlite3/prebuilds/darwin-arm64.node`; SQLite `3.53.4`; in-memory write/read passed. [Output](captures/bk-h3-integration-2026-12-01/native-sqlite.txt) |
| Lint | `npm run lint` | Exit 0. Oxlint completed with no warning/error output. [Output](captures/bk-h3-integration-2026-12-01/lint.txt) |
| Full tests | `npm test` | Exit 0. Client: 12 files, 98 tests passed. Server: 84 passed, 0 failed. Total: 182 passed. [Full output](captures/bk-h3-integration-2026-12-01/test.txt) |
| Production build | `npm run build` | Exit 0. Vite transformed 58 modules and completed the production build. [Output](captures/bk-h3-integration-2026-12-01/build.txt) |
| HTTP/SQLite smoke | `npm run smoke:h2` | Exit 0. Seven smoke checks passed against a temporary synthetic SQLite database: startup/schema, source-linked create/read, mismatch rejected 400, forbidden transition 409 with preservation, retained-source delete protection, changed source handling, and SQLite reopen. [Output](captures/bk-h3-integration-2026-12-01/smoke.txt) |

The full test log includes a printed `SqliteError: synthetic unrelated failure` from the test that deliberately injects a database trigger to verify error handling and rollback. That specific test passed; the backend summary is 84 passed, 0 failed. This is a test fixture output, not a reported failure from the candidate's normal database.

## Full and production dependency audits

Commands: `npm audit --json` and `npm audit --omit=dev --json`. Both exited **1**. On 2026-12-01, npm reported the same two findings in both dependency trees: one high and one moderate. The production-only result means these findings are present in the production dependency tree as resolved by this candidate's lockfile.

- `react-router@7.18.3` (transitive): high; npm reports affected range `7.0.0–7.18.4`, with advisories for [unbounded route-manifest expansion / SSR denial of service](https://github.com/advisories/GHSA-2rq8-3rm6-2w8f), [prototype pollution](https://github.com/advisories/GHSA-qhgm-jj2j-75wj), and [meta-refresh HTML escaping / XSS](https://github.com/advisories/GHSA-mjj8-rxh9-q8f5).
- `react-router-dom@7.18.3` (direct): moderate; npm reports affected range `7.11.0-pre.0–7.18.3`, via `react-router`.

npm marked fixes as available, but no audit fix or dependency edit was performed during this verification. These are captured dependency findings, not an assessment that each issue is reachable or harmless. [Full audit summary](captures/bk-h3-integration-2026-12-01/audit-full.txt) · [full raw JSON](captures/bk-h3-integration-2026-12-01/audit-full.json) · [production audit summary](captures/bk-h3-integration-2026-12-01/audit-production.txt) · [production raw JSON](captures/bk-h3-integration-2026-12-01/audit-production.json) · [Resolved versions](captures/bk-h3-integration-2026-12-01/audit-installed-packages.txt). [Issue #11](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/11) remains open; this fresh finding set must remain tracked there before any release decision.

## Isolated startup, synthetic state, and shutdown

Command: `PORT=0 npm run start:isolated`. The process reported a dynamically allocated loopback address `127.0.0.1:53985` and a temporary database at `/var/folders/qd/svj04r_x0ss6sfjx_sbd5v5h0000gn/T/qa-baseline-isolated-4UcVgm/synthetic.sqlite`.

- `GET /api/health`: HTTP 200, `{ "success": true, "data": { "status": "ok" }, "error": null }`.
- `GET /`: HTTP 200, `text/html`; served the built client document (`Bootcamp App`, root element present).
- Read-only SQLite inspection: 5 test cases, 2 suites, 1 test run, 0 bugs; schema version 1. These were synthetic seed rows.
- Sent SIGINT: server process exited 0. A post-stop health request returned `ECONNREFUSED`. The startup script left its generated temporary directory on disk after shutdown; I removed that exact synthetic directory and verified it no longer existed.

See [startup output](captures/bk-h3-integration-2026-12-01/isolated-startup.txt), [health/page/database checks](captures/bk-h3-integration-2026-12-01/isolated-checks.txt), and [shutdown/cleanup](captures/bk-h3-integration-2026-12-01/isolated-stop.txt).

## Interpretation and limits

The candidate installs, loads native SQLite, passes lint, all 182 automated tests, the production build, smoke checks, and the bounded isolated startup/health/shutdown check on the stated environment. The full and production audits still report dependency advisories; passing tests/build do not resolve or establish safety of those findings. No dependency repair was made here.

This is not a public deployment, a broad manual browser journey, a reachability analysis for the audit findings, or a release approval. The startup check verified the built entry document and health endpoint, plus synthetic database state; it did not exercise every UI journey. The temporary server was loopback-only and stopped.

## PR and review

- Existing evidence PR: [#28](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/28).
- MK (`DizzyWaters`) submitted [review 6134046515](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/28#pullrequestreview-6134046515), accepting the bounded integration observations while requesting inspectable mutation provenance. A matching non-applied artifact and recovery record are now provided in the [sensitivity follow-up](h3-bk-sensitivity.md#reviewable-artifact-follow-up--2026-12-01); final re-review remains pending.
- Original [lifecycle sensitivity evidence](h3-bk-sensitivity.md) is preserved unchanged. This verification does not repeat the mutation because the dependency changes do not warrant repeating it.
- No merge or release was performed or requested.
