# H3 Router-patched candidate verification — BK

Date: 2026-12-02. Independent verification by BK with Codex assistance. Tested application commit: [`a29ee70d157e5e6da1990991663526449b9a898d`](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/a29ee70d157e5e6da1990991663526449b9a898d), the updated `main` head used to create `codex/bk-h3-router-verification`.

## Environment and dependency resolution

A fresh isolated clone at `/private/tmp/bk-h3-router-verification` was checked out on the requested branch and exact SHA. Local environment: macOS 27.0.1, Darwin 27.0.0 arm64, Node `v24.20.0`, npm `11.19.1` (pinned CLI). `npm ci` exited 0, installing 200 packages and reporting zero vulnerabilities. The installed production tree resolves `react-router-dom@7.18.5` with `react-router@7.18.5`; `set-cookie-parser@2.7.2` remains resolved. `npm install-scripts ls` found no unreviewed install scripts. See [environment](captures/bk-h3-router-verification-2026-12-02/environment.txt), [install](captures/bk-h3-router-verification-2026-12-02/npm-ci.txt), [resolved versions](captures/bk-h3-router-verification-2026-12-02/installed-router.txt), and [script review](captures/bk-h3-router-verification-2026-12-02/install-scripts.txt).

## Local checks on the exact candidate

| Check | Command | Actual result |
| --- | --- | --- |
| Native SQLite | `npm run verify:sqlite` | Exit 0. Native Darwin arm64 binding loaded; SQLite 3.53.4; write/read passed. [Output](captures/bk-h3-router-verification-2026-12-02/native-sqlite.txt) |
| Focused navigation/recovery regressions | `npm run test -w client -- src/App.test.jsx src/components/NavBar.test.jsx src/pages/TestRunDetailPage.test.jsx src/pages/BugWorkflow.test.jsx src/pages/BugSourceAssurance.test.jsx` | Exit 0. 5 files, 56 tests passed. [Output](captures/bk-h3-router-verification-2026-12-02/focused-navigation-recovery.txt) |
| Production build | `npm run build` | Exit 0. Vite transformed 58 modules and completed. [Output](captures/bk-h3-router-verification-2026-12-02/build.txt) |
| HTTP/SQLite smoke | `npm run smoke:h2` | Exit 0. Seven scenarios passed on IPv4 loopback with owned temporary synthetic SQLite. [Output](captures/bk-h3-router-verification-2026-12-02/smoke.txt) |
| Full dependency audit | `npm audit --json` | Exit 0; npm reported 0 vulnerabilities. [Summary](captures/bk-h3-router-verification-2026-12-02/audit-full.txt) · [raw JSON](captures/bk-h3-router-verification-2026-12-02/audit-full.json) |
| Production dependency audit | `npm audit --omit=dev --json` | Exit 0; npm reported 0 vulnerabilities. [Summary](captures/bk-h3-router-verification-2026-12-02/audit-production.txt) · [raw JSON](captures/bk-h3-router-verification-2026-12-02/audit-production.json) |

## Reused full-suite CI

I did not rerun the full suite locally. GitHub Actions `verify` completed successfully on the **exact same candidate SHA** `a29ee70d157e5e6da1990991663526449b9a898d`: [workflow job 143280854556](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/46828923028/job/143280854556). It used Ubuntu 26.04.1, Node `v24.22.3`, npm `11.19.1` and passed `npm ci`, native SQLite verification, lint, `npm test`, build and smoke. Full-suite totals: 98 client tests across 12 files and 84 server tests, all passing. The CI log and local focused test are separate evidence; the 56 focused tests were also rerun locally on macOS at this SHA. [CI summary](captures/bk-h3-router-verification-2026-12-02/full-suite-ci.txt)

## Isolated startup and shutdown

Command: `PORT=0 npm run start:isolated`. The server bound to `127.0.0.1:55664` and reported its temporary database path. `GET /api/health` returned HTTP 200 with `{success:true,data:{status:"ok"},error:null}`; `GET /` returned HTTP 200 and the built client document. Read-only inspection found 5 synthetic test cases, 2 suites, 1 run, 0 bugs and schema version 1. SIGINT stopped the process with exit 0; a subsequent health request returned `ECONNREFUSED`. The startup script left its generated temporary directory in place, so I removed that exact synthetic directory and verified removal. See [startup](captures/bk-h3-router-verification-2026-12-02/isolated-startup.txt), [health/page/database checks](captures/bk-h3-router-verification-2026-12-02/isolated-checks.txt) and [stop/cleanup](captures/bk-h3-router-verification-2026-12-02/isolated-stop.txt).

## Interpretation and limitations

On this macOS arm64 checkout the requested Router versions, native SQLite, 56 focused tests, build, smoke, both audits, and isolated startup/shutdown all passed. Full-suite and lint results were reused from successful Actions on the same SHA, on Ubuntu x64. Focused client tests use jsdom and in-memory routing; startup checked the served page and health endpoint, not every UI path. Smoke and isolated startup used synthetic data on IPv4 loopback only. No public deployment, release, or broad real-browser journey is claimed.

No lifecycle sensitivity experiment was repeated: the Router dependency patch does not change application lifecycle code. Existing [sensitivity evidence](h3-bk-sensitivity.md) remains untouched.

## Work items and review

This verification supports [dependency issue #11](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/11) and [H3 issue #24](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/24). Evidence PR: [#30](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/30). MK (`DizzyWaters`) was requested as reviewer; the submitted review link is pending. The PR conversation is the review location. No merge or release was performed or requested.
