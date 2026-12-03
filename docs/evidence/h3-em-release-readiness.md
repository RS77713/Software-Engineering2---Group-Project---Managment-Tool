# H3 release-readiness record — EM

Date: 2026-12-03. Owner EM (`RS77713`); reviewer requested: MR (`makss-rivero`). **Proposed disposition, not a published release or completed feedback record.**

## Candidate and independent checks

Assessed application: `a29ee70d157e5e6da1990991663526449b9a898d`. Candidate `048ca5b318597e9863401707d67b2ce7e08a2696` adds reviewed BK evidence only; comparison across client, server, scripts, manifests/lock, workflow and configuration is empty. The later merge of this readiness PR may be tagged only if that runtime identity still holds and CI passes. Record the actual tag/resolved SHA afterward.

EM reviewed MR's initial dependency/backend work, client assurance (substituting for BK because BK authored that PR), and the Router follow-up. Links and dispositions are in the [H3 index](H3.md).

Windows x64 checks on 2026-12-02 used Node v24.21.0/npm 11.19.1 in a fresh isolated checkout at Router head `bd77b755794b75c4016140ab5fb54d507ab01607`. The installed tree confirmed Router/DOM 7.18.5 and compatible parser 2.7.2. Install/native/lint, 98 client + 84 server tests, build and seven-scenario HTTP/SQLite smoke passed. Both audits reported zero. [Structured record](captures/em-h3-readiness-2026-12-03/verification.json), [test capture](captures/em-h3-readiness-2026-12-03/tests.txt), [full audit](captures/em-h3-readiness-2026-12-03/audit-full.json), [production audit](captures/em-h3-readiness-2026-12-03/audit-production.json).

These captures are published on December 3 and describe December 2 execution, not a new run. The test capture normalizes local checkout paths and trailing layout whitespace; original outputs/command ledger remain in the private local archive. Assistance was used for review and execution on EM's workspace. Unrecorded personal/manual inspection or explanation is not asserted.

The printed `SQLITE_CONSTRAINT_TRIGGER` stack belongs to the passing deliberately injected database-failure/rollback test, not a failed suite result.

[BK's independent Mac arm64 Router check](h3-bk-router-verification.md), accepted in [MK review 6153238094](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/30#pullrequestreview-6153238094), ran 56 focused tests locally and reused exact-source full CI. Native/build/smoke/audits/startup/stop passed. This is separate environment evidence with stated jsdom/HTTP-document and source-provenance limits, not broad browser acceptance.

## Clean source and sensitivity applicability

The [source-identity record](captures/em-h3-readiness-2026-12-03/source-identity.json) records unchanged runtime/dependency source between assessed application and candidate. Production `server/bugs.js` is blob `8f22f32b5096f361430d91e7acd73a05721f58cd`; the lifecycle expected-transition test block matches the earlier experiment after LF/CRLF normalization.

The non-applied documentation patch matches original SHA-256 `2e5310f37808d6d80e0ea2ca8d0378435609aafa6ad9961962cff9fae64eb850`. No mutation was applied to the candidate. The original clean/failing/restored run is not relabelled as a newer experiment or a comprehensive state-preservation proof.

## Proposed issue #11 disposition

Accept the reviewed repairs **for an isolated local early release using synthetic data on IPv4 loopback**, after MR reviews this decision. The known dated finding set has been patched and independently checked; December 1 nonzero and December 2 zero scans remain separate history. Record this scope and the review in [issue #11](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/11) before closing its early-release repair task. Closing it must not claim public deployment/security certification.

The app remains unauthenticated. Ordinary startup can expose a wildcard listener and working database, while supported `start:isolated` selects fresh synthetic storage and loopback. Keep that supported boundary. Public/shared hosting, authentication, exhaustive accessibility, other browser/platform schedules and real historical-data migration require separate assessment. Audit data may change; at tagging inspect actual current results instead of rewriting dated captures or declaring future findings resolved.

## Decision and later execution

MR [approved PR #31 at exact head ee019ec5](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/31#pullrequestreview-6167550470). It merged at `90176e2d56567ba118fe95a877adcd0bb0705c69`; [main CI47154514860](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47154514860) passed with unchanged application/dependencies/workflow. On December 3, EM recorded the accepted issue #11 boundary, reran full/production audits (both exit 0, zero reported findings, unchanged lockfile) and published annotated [v0.2.0](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/releases/tag/v0.2.0) at that commit. The release includes the original audit JSON assets and reproducible notes.

After tagging, the assistant prepared a fresh exact-tag checkout, pinned install/native/build and synthetic loopback launch; EM supplied guided Chrome observations and [actual proxy feedback](../h3/proxy-feedback.md). The separate-fields request is selected in H4 issue #32. These are later execution records, distinct from the original readiness proposal and December 2 checks above. No H4 implementation, H3 submission, prerequisite completion or individual grade is asserted.
