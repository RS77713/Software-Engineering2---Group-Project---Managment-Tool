# MK H4 saved Bug reproduction editor — issue #35

Agent-executed work on 2026-12-05 for MK; no personal human execution or peer approval is implied. [Issue #35](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/35), parent [#32](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32). Branch `codex/mk-h4-bug-fields`; clean starting branch `codex/mk-h3-client-assurance` at `70561db7623e76f54d80a8fad1d3a4268e0c7da9` preserved. Main fetched and fast-forwarded before branch creation. Base **`50e2db4f784490b1d2884f4dbf31e9deaee06ce8`**; tested implementation/harness **`f063911fdb8c25c31affed7f6fe44b655be1d946`**. Subsequent commits contain evidence only.

## Approved requirements and decisions

Read [accepted H4 plan](../h4/change-plan.md), accepted revision `28d02248a0dfce0ec9dc48a8c0def7f8125c89fb`, [MR approval 6201375765](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/33#pullrequestreview-6201375765). Retrieved approval state APPROVED and its exact reviewed commit through GitHub. Issue #35 has no comments; parent #32 records acceptance and merge of PR #33. The implementation is awaiting BK review, not covered by that scope approval.

- C1/C2: exact canonical descriptions expose three labelled saved sections and independent edit fields; save/reopen retains the three trimmed values and identity.
- C3 and Compatibility decision: required fields, useful focus/associated errors, 5,000 Unicode code points including 27 label/separator code points; 5,001 rejected. Every structured save/conversion must uniquely decode to the same three trimmed values. Both literal embedded-Expected collision triples must retain inputs/original and send zero PUTs. Positive multiline Unicode remains supported.
- C4/C5: preserve pending lock, edited draft on refresh, uncertain-update blocking, fresh reads and explicit adoption/overwrite. Raw/ambiguous descriptions stay exact in a legacy Description editor; conversion is deliberate and retains both raw draft and original until confirmed save (or explicit adoption of refreshed server data).
- C6 and [H1 API §§2, 5.4](../h1/bug-api-contract.md): complete PUT includes current `testCaseId`, omits create-only/read-only source fields, and retains source/result/run/created identity. Source-linked case cannot change; standalone case replacement/omission/null semantics remain server behavior. This editor retains the current case as before; no new case selector or API restriction.
- [H1 client §§3, 8–11](../h1/client-behaviour.md), [H2 implementation/evidence](h2-mk-client.md) and existing `BugWorkflow.test.jsx` / `BugSourceAssurance.test.jsx`: keep creation/source loading, draft retention, no automatic POST/PUT retries, explicit fresh reconciliation and recovery. No backend, schema, routes, dependencies, manifests or lockfile changed. No MR dependency coordination was necessary.

`client/src/components/bug-description.js` recognizes only exact, losslessly round-trippable strings in the existing literal format. Repeated section delimiter lines, missing/reordered delimiters, unsupported spacing or ambiguous text use the raw path. It checks the number of literal delimiter lines and their order, lossless re-encoding and exact intended trimmed values. Plain multiline text and Unicode inside values work. The accepted format has reserved delimiter lines; rejected drafts require revision or the preserved legacy path, not guessed parsing.

`BugDetailPage.jsx` uses that adapter on initial load, confirmed save and explicit server adoption. `BugFields` is reused for structured mode without changing creation. Legacy conversion starts with empty fields; original saved text remains visible, raw edits and three-field edits remain separate, and returning to Description cancels conversion without a write or losing either local draft. API payload remains a single `description` string. Raw Description is sent as entered, without a new client trim/reformat step; the existing server trim contract still applies to deliberate raw edits.

## Expected versus observed

New `client/src/pages/BugEditor.test.jsx`: **26 tests**. Existing H2/H3 assertions were retained unchanged.

| Requirement | Actual observed check |
| --- | --- |
| Independent fields and saved display | Separate labelled sections; edit each of Steps, Expected and Actual alone; literal complete PUT assertion, other two unchanged; navigate/reopen restores intended trimmed values. |
| Required/length validation | Each blank reproduction input retains its entered value, receives associated error and focus, zero update calls. Independent 4,971/4,972-emoji Steps plus Expected=b/Actual=c yields assembled 5,000/5,001; exact payload accepted / error retained with zero update calls. |
| Ambiguous structured input | Both MR collision triples tested in deliberate conversion, with exact inputs/original retained, associated Steps error/focus and zero update calls. Ordinary canonical edit introducing the collision also rejected. Browser independently checks both triples for each raw/ambiguous fixture. |
| Legacy compatibility | Raw, ambiguous repeated Expected, repeated Steps, repeated Expected after Actual, reordered, missing and non-lossless-spacing text stays in Description. Opening sends no update; unrelated title save preserves description; refresh preserves draft; reopening preserves raw saved text. Conversion return retains raw and three-field drafts; rejected conversion retains original. |
| Positive multiline/Unicode | Literal multiline/Unicode conversion survives rejected write then saves/reopens trimmed fields; existing multiline old-release fixture also saves/reopens in real Chrome. |
| Source/case/recovery | Exact complete PUT asserts only title/description/severity/status/current case; source/result/run/created display links retained. Standalone current case retained without introducing source fields. Pending duplicate submits make one update and block refresh/editing. Failed recovery read cannot expose choices; successful refresh does not replace edited fields; adoption changes fields without PUT; keep-draft permits only a subsequent explicit Save. A late refresh after route departure cannot alter the new route or write. Existing uncertain POST/PUT and source race tests pass. |

Mocked component calls establish UI decisions/payloads, not persistence. Real browser/API/storage checks below independently establish the selected persisted outcomes.

## Actual environment and commands

Linux x86_64, Node **v24.22.1**, npm **11.19.1**, native SQLite **3.53.4**; installed Chrome version in [browser-results.json](captures/mk-h4-2026-12-05/browser-results.json). Commands used `PATH=/home/dizzywaters/.nvm/versions/node/v24.22.1/bin:$PATH`. Initial default Node v26.12.1/npm 11.20.0 was inspected but excluded from verification. Existing `node_modules` reused; no fresh installation claimed. Package manifests/lockfile inspected before work. Repository workflow `.github/workflows/ci.yml` guided the full checks.

All following runs are this agent's new H4 executions at `f063911fdb8c25c31affed7f6fe44b655be1d946`, with exact command/output/exit retained under [dated captures](captures/mk-h4-2026-12-05/results.json):

| Exact command | Actual result | Output |
| --- | --- | --- |
| `node node_modules/vitest/vitest.mjs run --root client src/pages/BugEditor.test.jsx src/pages/BugWorkflow.test.jsx src/pages/BugSourceAssurance.test.jsx` | exit 0; **72 tests / 3 files** | [focused.txt](captures/mk-h4-2026-12-05/focused.txt) |
| `npm test` | exit 0; **124 client tests / 13 files; 84 server tests**, no failed/skipped server tests | [tests.txt](captures/mk-h4-2026-12-05/tests.txt) |
| `npm run lint` | exit 0; no warnings | [lint.txt](captures/mk-h4-2026-12-05/lint.txt) |
| `npm run build` | exit 0; 60 modules | [build.txt](captures/mk-h4-2026-12-05/build.txt) |
| `npm run verify:sqlite` | exit 0; native write/read passed | [sqlite.txt](captures/mk-h4-2026-12-05/sqlite.txt) |
| `npm run smoke:h2` | exit 0; seven real HTTP/SQLite checks, including negative unchanged-state and reopen | [smoke.txt](captures/mk-h4-2026-12-05/smoke.txt) |
| `node docs/evidence/captures/mk-h4-2026-12-05/browser-check.mjs` | exit 0; six grouped compatibility observations, **4 browser PUTs**, zero browser exceptions | [browser.txt](captures/mk-h4-2026-12-05/browser.txt), [details](captures/mk-h4-2026-12-05/browser-results.json) |
| `git diff --check` | exit 0 | [diff-check.txt](captures/mk-h4-2026-12-05/diff-check.txt) |

Full test output includes `SqliteError: synthetic unrelated failure`, intentionally injected by the existing passing backend negative test; it is not an unhandled failed check. An exploratory build printed npm's update notice (11.19.1 to 12.2.3); no update made, final captured build has no warning. Initial development run: 4 failed / 64 passed, exposing required-error precedence plus test-harness DOM serialization/fieldset and pending-button query mistakes; corrected before final verification. First browser harness run exited 1 because CDP polling tried serializing a DOM object; boolean polling fixed it. These preliminary runs are not claimed as passing; the retained final outputs are the executed successful runs.

## Old-release fixture and browser provenance

[Reproducible browser harness](captures/mk-h4-2026-12-05/browser-check.mjs) exports `server` and `package.json` from actual tag **v0.2.0**, resolved `90176e2d56567ba118fe95a877adcd0bb0705c69`, into an owned temporary directory and reuses installed dependencies. The tagged app creates a fresh synthetic SQLite database and four Bugs through its actual HTTP API: ordinary canonical, multiline/Unicode, raw legacy and the ambiguous collision. Exact initial resources are retained in `fixturesBefore`.

The tagged server stops. The current app opens the same file and exact HTTP resource equality is asserted before any editing. Installed headless Chrome then opens the built client: edit only Expected/save/reopen, edit multiline Actual/save/reopen, and for raw/ambiguous fixtures try both collision triples, return to Description, save only title and reopen. Browser network capture asserts exact complete PUT and no PUT for either collision; four explicit successful browser updates total. Direct HTTP sends an invalid-description PUT returning 400; full resource including timestamps remains equal before/after.

The current app stops; a fresh readonly SQLite connection compares all four exact descriptions, source/result/case and created identities against final API resources, with integrity `ok` and no FK violations. The disposable database, tag export and Chrome profile are removed by the harness. No active walkthrough database is used or committed. Synthetic fixtures demonstrate compatibility; no historical production-data migration is claimed. No migration needed because the same description storage/API is retained; `git diff v0.2.0 -- server/bugs.js server/migrations/001-bugs.sql server/routes/bugs.js` was empty.

Reuse EM's actual [H3 before screenshot](captures/em-h3-proxy-2026-12-03/06-requested-separate-fields.png) with its [provenance](../h3/proxy-feedback.md). This run's inspected [after screenshot](captures/mk-h4-2026-12-05/after-editor.png) shows both separately labelled saved details and editable fields. It is an agent-operated synthetic example, not new human feedback.

## Review, limitations and handoff

GitHub authenticated identity verified as **DizzyWaters** before publication; configured commit identity is MK. BK (`bkuvshinnikov`) is the requested implementation reviewer. Publication and request status are recorded below after the PR exists. Human review, reviewed implementation SHA/review URL and independent personal verification remain pending; do not substitute the plan approval for feature approval. The relevant result reproduced here is the real old-release/browser/SQLite compatibility run explained above; this does not claim MK personally ran it or reviewed BK's forthcoming sequence work.

No dependency changes, no automatic writes/retries, no migration, no schema/API expansion, no deployment, tag or merge. Existing creation, source loading and H2/H3 tests passed unchanged. Browser coverage is one installed Chrome on Linux; uncertainty/failing/stale-read UI paths use mocked APIs in the new and retained regressions, while the H2 real lost-response evidence is historical context only. Leaving the detail route preserves saved server text and issues no write; detail drafts retain the existing in-page lifetime, without a new cross-route persistence feature. Last accepted write remains the API concurrency rule. MR's shared contract/fixture work and BK's bounded sequence work remain separately owned and are not claimed by this branch.

Publication: [PR #40](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/40), targeting main, authored by `DizzyWaters`. GitHub PR API confirmed requested reviewer **`bkuvshinnikov`**, state OPEN, `mergedAt: null`, and no submitted implementation reviews. Initial published evidence commit: `4449c44552e96258ad4751dd343cafa13bec4415`. [CI run](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47503704651) was IN_PROGRESS when inspected; not claimed passed. This publication-only follow-up does not alter the tested implementation. No merge performed.
