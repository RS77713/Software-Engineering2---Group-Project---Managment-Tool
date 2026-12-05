# H4 shared Bug contract and old-release compatibility

Date 5 December 2026. Owner MR (`makss-rivero`). Reviewer EM (`RS77713`).

- Work items [#36][task] and [#32][parent], under the [accepted H4 plan][plan].
- Branch `codex/mr-h4-contract-integration` from `50e2db4f784490b1d2884f4dbf31e9deaee06ce8`.
- Tested [`509bbcf73d04eddd626e43c0473a6774ad76049b`][tested]. The evidence is in a separate documentation commit.

The shared contract passed on both adapters. The production HTTP checks recovered all four release Bugs after reopening the SQLite file, and all six rejected writes preserved the complete stored snapshot. The file stayed at schema version 1 with unchanged schema definitions and inherited data. These results support retaining the existing API payload and SQLite schema for the bounded H4 change.

## Shared contract and BK handoff

The [adapters][adapters] export `createSqliteBugAdapter()` and `createFakeBugAdapter()`. Each exposes synchronous `reset({ status, kind })`, `read()`, `update(payload)`, and `close()`. The default reset creates an open source-linked Bug with result/case/run IDs `50/10/40`. Reset accepts all four initial statuses. `kind: 'standalone'` selects the supplementary fixture. Successful operations return a complete Bug resource. A domain rejection throws with a numeric `error.status`. The interface and a complete update example were shared before execution. [BK handoff in issue #37][handoff]

One [contract suite][contract] applies literal expectations to the tagged fixture loaded in SQLite and to the minimal fake. Each adapter passed five tests. Those tests cover the four starting states, an allowed transition, an accepted same-status edit, and forbidden or invalid writes that preserve the full Bug resource. Accepted timestamps are validated and read back using each adapter's own clock. Rejected writes preserve both timestamps.

The source-linked fixture retains case `10` in its complete PUT. Missing, null, and different cases are 409. A malformed case is 400. The standalone fixture starts with case `20`, can change to case `10`, and can clear the link by omission or null. The case-link checks are separate from BK's six-operation enumeration. The production adapter invokes `getBug` and `updateBug` against SQLite. The real-boundary checks below provide the HTTP, SQL and reopen evidence.

## v0.2.0 fixture provenance and cleanup

[v0.2.0][release] is the annotated tag object `d675a879de8c99f8e2bb3ed8a62e998b81e33eb4` resolving to `90176e2d56567ba118fe95a877adcd0bb0705c69`. A clean detached checkout used its locked dependencies and actual `server/db.js` initializer and `createBug` function. The [generator][generator] creates the synthetic source and case rows, creates the Bugs through the tagged function, then assigns fixed synthetic timestamps for reproducibility. It checks the stored records against the [literal values][records]. The four rows cover canonical source-linked text, multiline Unicode standalone text, an unstructured note with internal whitespace, and ambiguous text with repeated section delimiters.

The [SQL fixture][fixture] is a logical dump of that release database with the captured `user_version = 1`. Its SHA-256 is `a99d9f4dfeea50c0c1bc8cb2d5e53c3ec5f92c7fc32596ec93f1a0e9f55a303b`. The exact tested generator regenerated the committed SQL byte for byte with SQLite native 3.53.4 and SQLite CLI 3.39.5. The CLI is used for regeneration. The test runner loads the committed SQL with the installed native binding.

Regenerate from a fresh temporary worktree using the pinned Node/npm setup.

```sh
h4_fixture_root="$(mktemp -d)"
git worktree add --detach "$h4_fixture_root/v0.2.0" v0.2.0
(cd "$h4_fixture_root/v0.2.0" && npm ci)
node server/test/fixtures/create-h4-v020-fixture.mjs "$h4_fixture_root/v0.2.0" > "$h4_fixture_root/h4-v020-bugs.sql"
cmp server/test/fixtures/h4-v020-bugs.sql "$h4_fixture_root/h4-v020-bugs.sql"
git worktree remove "$h4_fixture_root/v0.2.0"
```

The generator removed its temporary SQLite directory. The [file-backed suite][compatibility] loaded a separate copy before importing the current app, bound its listener to an OS-selected IPv4 loopback port, and closed the listener and native handles before cleanup. It verified that its SQLite directory was removed. The detached release checkout was removed, and the working database file metadata matched its pre-check values. [Cleanup record][results]

## Expected and observed file-backed results

| Check | Expected | Observed |
| --- | --- | --- |
| Open the tagged fixture with production initialization and GET all four Bugs | Schema, version, records, IDs, sequences and original text stay intact | All four GETs returned 200 and matched the literal resources. The complete SQLite snapshot matched before and after the reads. |
| Change the canonical Expected text and retitle the raw Bug through PUT | The intended values persist. Other reproduction content, original source/case/run identity and created timestamps are preserved. | Both writes and their follow-up GETs returned 200. Only the intended values and accepted update timestamps could differ. |
| Reject an invalid description, a forbidden status and invalid linked-case updates | 400 for invalid description or malformed case. 409 for forbidden status or missing/null/different linked case. | All six responses matched their expected status and error envelope. After each attempt, the entire SQLite snapshot equaled the pre-request snapshot. |
| Replace the standalone case and then clear it by omission and null | Each permitted PUT changes the case as requested and preserves the Unicode text and identity. | Read-back matched case `10`, then null on omission, case `20` on replacement and null on explicit clearing. |
| Close and reopen the same SQLite file | Recover all four expected rows, including the untouched ambiguous input, with unchanged logical schema and valid references. | A new read-only native connection recovered all four expected resources. Schema/version, inherited rows and sequences matched, and the foreign-key check returned zero violations. |

This bounded reproduction uses the actual HTTP handlers and a file-backed synthetic database. The retained text and identity support no migration for this data shape. MK owns browser parsing, structured save and recovery checks in [#35][client]. BK owns the independent finite sequence results in [#37][sequences].

## Command results

Tested from a clean export on macOS 13.7.8 x86_64, Node 24.22.1 and npm 11.19.1. The native SQLite 3.53.4 Darwin x64 binding passed write/read. The [command ledger][results] records exact commands, UTC execution times where captured, exit codes and fixture identity. The [console capture][checks] retains the outputs with local paths and trailing layout whitespace normalized.

| Command | Result |
| --- | --- |
| `npm ci` | Exit 0 in the tagged and tested checkouts. |
| `npm run verify:sqlite` | Exit 0. Native write/read passed. |
| `node --test server/test/h4-bug-contract.test.js server/test/h4-bug-compatibility.test.js` | Exit 0. All **15 tests** passed, including compatibility subtests. |
| `npm test` | Exit 0. **98 client + 99 server tests** passed through the ordinary runner. The synthetic SQLite stack in the log belongs to the existing passing suite-deletion rollback test. |
| `npm run lint` and `npm run build` | Exit 0 for each. |
| `npm run smoke:h2` | Exit 0. All seven API/SQLite scenarios passed. |

Assistance was used to prepare the fixtures and tests and to execute and inspect the captured checks. This record supplies the observed results and the reasoning for the no-migration decision. MR's personal inspection and EM's substantive review are pending.

[task]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/36
[parent]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32
[client]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/35
[sequences]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/37
[handoff]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/37#issuecomment-7434687632
[release]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/releases/tag/v0.2.0
[tested]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/509bbcf73d04eddd626e43c0473a6774ad76049b
[plan]: ../h4/change-plan.md
[adapters]: ../../server/test/support/h4-bug-adapters.js
[contract]: ../../server/test/h4-bug-contract.test.js
[compatibility]: ../../server/test/h4-bug-compatibility.test.js
[generator]: ../../server/test/fixtures/create-h4-v020-fixture.mjs
[records]: ../../server/test/fixtures/h4-v020-bugs.js
[fixture]: ../../server/test/fixtures/h4-v020-bugs.sql
[results]: captures/mr-h4-2026-12-05/results.json
[checks]: captures/mr-h4-2026-12-05/checks.txt
