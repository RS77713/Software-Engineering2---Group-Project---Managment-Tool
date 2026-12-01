# H3 React Router follow-up

Date 1 December 2026. Owner MR (`makss-rivero`). Reviewer EM (`RS77713`).

- Branch `codex/mr-h3-router-followup` from updated `main` at [`fcf75decea74dd1bb80082877d93f00c5f4e3bea`][base].
- Tested patch [`0fafa84e084ca2d5342e1dec028801aed72ad356`][tested]. The evidence is in a separate documentation commit.
- Work items [#11][dependencies] and [#24][h3].

## Patch selection

Updated the client’s `react-router-dom` range from `^7.1.5` to `^7.18.5`. The lockfile resolves `react-router-dom` and its exact `react-router` dependency from 7.18.3 to 7.18.5. This is the first 7.x patch that covers all three advisories cited in the issue. [Patch diff][tested]

| Advisory in the starting audit | First fixed 7.x version |
| --- | --- |
| SSR route-manifest expansion | 7.18.5 · [GHSA-2rq8-3rm6-2w8f][manifest] |
| Vendored deserializer prototype pollution | 7.18.5 · [GHSA-qhgm-jj2j-75wj][deserializer] |
| Meta-refresh escaping | 7.18.4 · [GHSA-mjj8-rxh9-q8f5][meta-refresh] |

Registry metadata confirms that both 7.18.5 releases support Node 20 or later and React 18 or later. Router DOM requires the matching Router release. npm generated the new Router records in a temporary export. Its resolver also selected `set-cookie-parser` 2.7.3. The repair retains the 2.7.2 record from `main`, which satisfies Router’s unchanged `^2.6.0` requirement. A clean install and `npm ls` verified the resulting tree. [Resolution and installed tree][checks]

The app renders routes in the client’s `BrowserRouter` and Express serves the built static assets and HTML fallback. The inspected entry points use client-side routing. The advisory disposition comes from the patched dependency versions and renewed audits. [Client entry point][client] · [Express app][server]

## Dated npm audits

| Command | Updated main on 1 December | Patched commit on 1 December |
| --- | --- | --- |
| `npm audit --json` | Exit 1. Two affected package records, one high and one moderate. [Before][full-before] | Exit 0. Zero reported. [After][full-after] |
| `npm audit --omit=dev --json` | Exit 1. Two affected package records, one high and one moderate. [Before][prod-before] | Exit 0. Zero reported. [After][prod-after] |

The two starting records are `react-router` and its dependent `react-router-dom`. Their advisory entries refer to the three underlying findings above. Counts describe the locked npm tree at capture time. The ledger links each raw report to its revision and run time. [Command ledger][results] · [Earlier backend audits][history] · [BK’s combined-candidate verification][bk]

## Verification

Ran from a clean export of the tested commit on macOS 13.7.8 x86_64 with Node 24.22.1 and npm 11.19.1. The installed SQLite binding was Darwin x64 with SQLite 3.53.4. The command ledger records both lockfile hashes, UTC times and exit codes. [Command ledger][results] · [Command output][checks]

| Check | Observed result |
| --- | --- |
| `npm ci`, installed dependency tree and install-script review | Exit 0. 200 packages installed, both Router packages at 7.18.5 and the compatible parser at 2.7.2. Zero unreviewed install scripts. |
| Focused client regressions | Exit 0. **56 tests passed** across `App`, `NavBar`, `TestRunDetailPage`, `BugWorkflow` and `BugSourceAssurance`. |
| `npm run verify:sqlite` | Exit 0. Native write/read passed. |
| `npm run lint` and `npm run build` | Exit 0 for each. The Vite production client built successfully. |
| `npm test` | Exit 0. **98 client and 84 server tests passed**. |
| `npm run smoke:h2` | Exit 0. **Seven API and SQLite scenarios passed** using IPv4 loopback and an owned synthetic database removed at completion. |

The focused suite exercises navigation links, the failed-result route into Bug creation, stale responses after a route change, and draft retention through an uncertain write and fresh reads. These checks use jsdom and in-memory routing. The smoke exercises real API/database boundaries. Real-browser behaviour, other local platforms and public exposure remain outside this run. [H3 verification plan][plan]

Assistance was used to inspect the package records, prepare the patch and run the checks. EM’s review and BK’s independent verification of this candidate are pending. The proposed trust boundary is the documented isolated IPv4 loopback setup with synthetic data. The team records its release decision under issue #11. [Supported isolated setup][setup] · [Dependency issue][dependencies]

[base]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/fcf75decea74dd1bb80082877d93f00c5f4e3bea
[tested]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/0fafa84e084ca2d5342e1dec028801aed72ad356
[dependencies]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/11
[h3]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/24
[manifest]: https://github.com/advisories/GHSA-2rq8-3rm6-2w8f
[deserializer]: https://github.com/advisories/GHSA-qhgm-jj2j-75wj
[meta-refresh]: https://github.com/advisories/GHSA-mjj8-rxh9-q8f5
[client]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/0fafa84e084ca2d5342e1dec028801aed72ad356/client/src/main.jsx
[server]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/0fafa84e084ca2d5342e1dec028801aed72ad356/server/app.js
[history]: h3-mr-backend.md#dependency-graph-and-disposition-for-issue-11
[bk]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/6adbe8776456e80812c7e33f14130eeb8312a7bf/docs/evidence/h3-bk-integration.md
[setup]: ../../README.md#isolated-local-demonstration-and-verification
[plan]: ../h3/verification-plan.md
[results]: captures/mr-h3-router-2026-12-01/results.json
[checks]: captures/mr-h3-router-2026-12-01/checks.txt
[full-before]: captures/mr-h3-router-2026-12-01/audit-full-before.json
[full-after]: captures/mr-h3-router-2026-12-01/audit-full-after.json
[prod-before]: captures/mr-h3-router-2026-12-01/audit-production-before.json
[prod-after]: captures/mr-h3-router-2026-12-01/audit-production-after.json
