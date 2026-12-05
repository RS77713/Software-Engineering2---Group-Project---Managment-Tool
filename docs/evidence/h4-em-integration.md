# H4 integration verification and H5 handoff — EM

Recorded 2026-12-05. Technical checkpoint **`4fa2f42fe178feef1b93d823fa69ed6a573fb4bc`**. MR [approved this record and the H5 handoff][handoff-review] at exact head `8bd64ca6e9f685cc16917034f02280c86790dd87`; PR #42 merged at `3196cb064d21dea1330c74dd292a5e8b2e26459a`. Submission remains pending. Execution/review used assistance; unrecorded human/manual actions are not asserted.

## Accepted work and exact-head integration

| Artifact | Accepted head / non-author decision | Main merge |
| --- | --- | --- |
| MR contract, tagged fixture and real boundary [PR #39][39] | `5b081e4686130def7a6c7a1c8e239b974f6f1eff`; [EM approval6202249671][mr-review] | `152b27a6d9212151e9cdc8fc57aadbdb6b1c221a` |
| MK editor [PR #40][40] | `988f950b8479f7a69b91d9d8cdd0119ad1136ff3`; [BK approval6202599689][mk-review] | `b3aa0f80cfe127cb68486dd3fbeb25b0236f6ab1` |
| BK finite sequence [PR #41][41] | `dd2df6277754f5474443ae2bd6bde4643a0b1c9d`; [MK approval6202727772][bk-review] | `4fa2f42fe178feef1b93d823fa69ed6a573fb4bc` |

Each merge used the exact reviewed head. EM's [specific hint finding][finding] was corrected: an ordinary canonical editor offers revision only, while legacy conversion retains its available Return to Description action. EM checked the delta and 26 focused tests before resolving the finding. BK accepted that corrected implementation. A later BK publication note incorrectly named its PR author; EM checked GitHub metadata and corrected only that line before MK's final approval. No sequence source or execution capture was rewritten.

The assessed client/server/scripts/manifests/lock/workflow/configuration tree is identical to local rehearsal `4dbd89248c0a5ee128ffca9f307d8f0bc6ead8a6`. The [identity record](captures/em-h4-2026-12-05/source-identity.json) records the empty diff. Backend domain/API/initializer/migration source is unchanged from H3 `v0.2.0`; its schema remains version1. This identity supports reuse of the described checks, not a claim that every earlier run used the final Git commit.

## Independent Windows runs and final CI

Windows x64, Node **24.21.0**, pinned npm **11.19.1** and native SQLite **3.53.4**. Fresh isolated installs were made for the MR review and initial combined rehearsal. Subsequent targeted checks reused that unchanged dependency tree. [Exact commands/exits/source ledger](captures/em-h4-2026-12-05/verification.json).

| Run and source | Expected versus observed | Capture / limit |
| --- | --- | --- |
| MR head `5b081e4…` | Actual SQLite/fake contract plus production HTTP/file compatibility: **15 passed**, six expected400/409 requests with complete unchanged database snapshots, four resources recovered after read-only reopen, test-owned directory removal verified. | [Focused output](captures/em-h4-2026-12-05/em-mr-focused.txt), [native](captures/em-h4-2026-12-05/em-mr-native.txt). No local duplicate full suite for this isolated PR review. |
| Initial combined `0f2ec22…`: MR merge + MK head `3dce4cb…` | Fresh install/native, lint, **124 client +99 server=223 tests**, build and seven-scenario smoke all exited0. | [Tests](captures/em-h4-2026-12-05/em-combined-tests.txt), [smoke](captures/em-h4-2026-12-05/em-combined-smoke.txt); before the small hint correction and new BK sequence tests. It is not the final230-test run. |
| Corrected editor rehearsal `d7dd8e7…` | `BugEditor.test.jsx`: **26 passed**; canonical and legacy guidance now match available actions, preserving focus/error/draft/zero-PUT assertions. | [Focused output](captures/em-h4-2026-12-05/em-mk-correction-focused.txt). No redundant reinstall/full local suite/browser replay for the copy/test delta. |
| BK + corrected editor + MR rehearsal `4dbd892…` | Sequence/shared-contract: **17 passed**. Each adapter reproduced1036sequences/2904operations:1193accepted,743forbidden-transition rejections,968validation rejections; no oracle mismatch within the bound. | [Output](captures/em-h4-2026-12-05/em-bk-sequence-contract.txt). Production adapter uses in-memory SQLite; this check is not HTTP/file/browser verification. |
| Actual assessed main `4fa2f42…` | [CI47515916457][ci], job145661306441: **124 client +106 server=230 tests**; install/native/lint/build/smoke all passed. Ubuntu26.04, Node24.22.3/npm11.19.1/native SQLite3.53.4. | [Original job][job] metadata/log inspected; [summary](captures/em-h4-2026-12-05/ci-summary.json). This is a new actual combined CI run, not a local EM full-suite claim or an addition of overlapping focused counts. |

The existing synthetic SQLite error stack is printed by a passing deliberately injected rollback test. No failed test is hidden by the passing summaries. Selected Windows captures normalize workspace paths, LF/layout whitespace only; original files/hashes and transformations are identified in the [manifest](captures/em-h4-2026-12-05/manifest.json). No execution output was reconstructed or re-dated.

## State and compatibility findings

The independently written sequence oracle uses literal accepted lifecycle edges, all four initial source-linked states and six operations of length0–3. Success preserves immutable origin while permitting the documented editable update; successful timestamps need not match across adapters. Rejections preserve the full row including timestamps. The fake illustrates only this limited contract. Standalone case replacement/omission/null and actual HTTP/file behavior are separate [MR checks](h4-mr-contract-integration.md), not extra operations silently included in BK's count.

The [old-release fixture generator](../../server/test/fixtures/create-h4-v020-fixture.mjs) pins actual `v0.2.0` initialization/creation and fixed synthetic timestamps. The [four literal resources](../../server/test/fixtures/h4-v020-bugs.js) include canonical source-linked, multiline Unicode, raw and ambiguous descriptions. MR's captured Mac regeneration was byte-identical to the [committed SQL](../../server/test/fixtures/h4-v020-bugs.sql). Committed SHA-256 is `a99d9f4dfeea50c0c1bc8cb2d5e53c3ec5f92c7fc32596ec93f1a0e9f55a303b`; the Windows CRLF checkout has a different byte digest but normalizes to those same committed bytes. The Windows logical fixture/HTTP/reopen checks passed. SQLite CLI is absent on this Windows environment, so EM did not claim a fresh CLI dump regeneration here.

The no-migration decision has both source identity and actual old-fixture read/update/reopen evidence. It does not imply live production-data migration or recovery acceptance. MK's separate [Chrome/API/SQLite run](h4-mk-editor.md#old-release-fixture-and-browser-provenance) establishes the selected visible field/edit/reopen and raw preservation outcomes; EM inspected its supplied [after image](captures/mk-h4-2026-12-05/after-editor.png) without claiming another browser session.

MK's [substantive sequence review][bk-review] independently checked the enumeration/counts and ran a targeted HTTP/SQL rejection check. Its supplementary22-test Linux run used Node26.12.1 outside the project pin. It remains accurately labelled supplementary; the supported reproduction evidence is the Node24 author/EM/CI runs above, and no expanded Node26 support is inferred.

## H5 handoff and bounded risks

H5 receives assessed source `4fa2f42fe178feef1b93d823fa69ed6a573fb4bc`, historical early release `v0.2.0` -> `90176e2d56567ba118fe95a877adcd0bb0705c69`, the three accepted PRs, [current CI][ci], the old-fixture tests and their limits. No H4 tag is required or created.

| Risk / boundary | H5 consequence |
| --- | --- |
| Supported use is IPv4 loopback with fresh synthetic SQLite; ordinary startup can expose a wildcard listener/working database. Authentication/public exposure is not accepted. | Reuse isolated synthetic targets for operational acceptance and recovery; separately review any wider trust boundary. |
| API description/schema remain unchanged; structured fields have strict unique/lossless encoding. Raw/ambiguous descriptions use an explicit legacy path; drafts have the existing in-page lifetime. | Preserve original/raw data and deliberate conversion behavior. Verify both release/app and data restoration independently; source compatibility alone is not rollback proof. |
| Accepted concurrent edits use last write; uncertain submissions require explicit recovery choices. | Do not claim exactly-once/concurrency guarantees from these tests. Retain explicit user decisions in acceptance/recovery scenarios. |
| Property exploration is one synthetic linked Bug, six operations, maximum length3; fake/memory checks are narrower than file HTTP/browser checks. | Carry the exact bound and separate standalone/real-boundary evidence; do not claim exhaustive system assurance. |

Operational release, rollback and isolated data restoration have **not** been executed by this H4 record. MR [accepted the final evidence/H5 risk handoff][handoff-review], independently enumerated the counts and checked fixture/source/CI/capture provenance and the real-boundary results. Individual evidence retains the actual assistance/reproduction/inspection scopes linked in the index; unrecorded personal actions, course prerequisite completion, Moodle submission and instructor grading are not asserted.

[39]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/39
[40]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/40
[41]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/41
[mr-review]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/39#pullrequestreview-6202249671
[mk-review]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/40#pullrequestreview-6202599689
[bk-review]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/41#pullrequestreview-6202727772
[finding]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/40#discussion_r4810474951
[ci]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47515916457
[job]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47515916457/job/145661306441
[handoff-review]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/42#pullrequestreview-6202871698
