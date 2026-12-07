# H5 operational release — EM

**Published 2026-12-07.** This report covers publication and verification of the tagged build. BK's subsequent rollback and restoration are recorded in the recovery report and final index. [v1.0.0 release](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/releases/tag/v1.0.0) · [BK's recovery evidence](h5-bk-recovery.md) · [H5 index](H5.md).

| Identity | Actual value |
| --- | --- |
| Annotated tag | `v1.0.0`, object **`c455be89ff777f1fdd0c02702836bcf920ce1b0c`** |
| Peeled release commit | **`4b412b36b35e28e7d37cd309573d8341ae3a9874`**, merge of PR #53 |
| Readiness review | MR [approved993850c](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/53#pullrequestreview-6223252596), independently checked source/CI/schema, recomputed p95, examined trust and pending recovery |
| Exact merge CI | [Run47858787439](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47858787439), job146766911013: **124 client +115 server =239 passes**, native SQLite, lint, build and seven fresh-store smoke checks |
| Operating profile | Tagged source package; Node24/npm11.19.1; isolated IPv4 loopback, owned synthetic store; platform-specific install/build |
| Retained rollback artifact | H4 `c582623190951bcbbbd5bfab766d6aea89a2f672`; unchanged compatible schema1/initializer/migration inputs; actual BK version switch remains future |

Remote tag object and peeled SHA were re-read after push and match. The release API confirms published/non-draft/non-prerelease and **five attached JSON assets**. [Publication/asset URLs](captures/em-h5-v1.0.0-2026-12-07/publication.json), [release identity](captures/em-h5-v1.0.0-2026-12-07/release-identity.json). Local bytes of all five assets match the GitHub API SHA-256 digests and sizes; the checksum asset separately verifies the other four. No tag/history movement or unrelated source change occurred.

## Actual tagged-artifact check

After the tag was pushed, EM created a **new** owned temporary environment and detached worktree at the actual tag. Pinned install, native SQLite write/read and Vite build exited0 on Windows Node24.21.0/npm11.19.1/SQLite3.53.4. The artifact remained a clean checkout. [Install](captures/em-h5-v1.0.0-2026-12-07/tag-install.txt), [native](captures/em-h5-v1.0.0-2026-12-07/tag-native.txt), [build](captures/em-h5-v1.0.0-2026-12-07/tag-build.txt).

The managed runner verified actual release source SHA, lock/config/schema/build and served entry/script fingerprints, explicit registered synthetic database and IPv4 loopback listener. HTTP200 responses matched health, complete known linked Bug1 and marker Bug5. Bug1 retained case10/result50/run40 and exact canonical reproduction; the marker matched its creation receipt and fixed synthetic fields. Shutdown acknowledged exit0, the full closed logical state matched the pre-run snapshot and the environment lease was released. [Observed verification and all responses](captures/em-h5-v1.0.0-2026-12-07/tagged-artifact-verification.json), [process summary](captures/em-h5-v1.0.0-2026-12-07/tag-smoke.txt).

This check performs no version rollback, backup or restore. The earlier full Windows journey9/20-read observation remains separately identified at equivalent source37fcbc6 and is not relabelled as an actual-tag full-suite run. Exact Git scope checks verified client/server/helpers/tests/fixtures/workflow/lock/config equality to the actual release; the clean Bug blob remains8f22f32…. [Reviewed readiness/equivalence evidence](../h5/operational-release-readiness.md).

## Assets, limits and handoff at publication

Full and production audits report0 advisories from the dated2026-12-07 capture on the identical locked graph. [Full](captures/em-h5-v1.0.0-2026-12-07/audit-full.json), [production](captures/em-h5-v1.0.0-2026-12-07/audit-production.json), [asset checksums](captures/em-h5-v1.0.0-2026-12-07/asset-checksums.json). These are dated registry signals. This release adds no authentication or public-hosting acceptance and makes no universal recovery/load/power-failure claim.

Use the **actual release's** [runbook](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/v1.0.0/docs/h5/runbook.md); runbook source commit is4b412b36b35e28e7d37cd309573d8341ae3a9874. Before BK execution, MK must accept revised [checklist PR #51](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/51), now `ef62f9c0aa1d50279db5e45597a9c669807bfb0f`, against the three remaining ordering/prerequisite/failure gates. Publication does not override that requirement.

After approval, BK executes MR's accepted procedure independently in his own newly named synthetic environment. Build/register this actual release and retained H4 first. Then separately demonstrate (A) operational -> H4 -> operational on the same known store with HTTP reads, acknowledged stops and closed-state comparisons, and (B) an independent literal source manifest, consistent backup, fresh-target restore and the runbook-matched Bug1 update with preserved origin/original/backup. Record actual commands/exits/expected-actual, identities, digest/manifests, one observed limitation/response and prospective H6 need. MK reviews the resulting evidence. A backup file, author/EM rehearsal or publication alone does not establish either result.

Original outputs, fresh artifact and synthetic data remain privately retained. [Capture manifest](captures/em-h5-v1.0.0-2026-12-07/manifest.json) distinguishes byte-identical release assets from normalized process logs; release verification paths were redacted before upload and are not usable ownership records. These are agent-executed EM checks; no unrecorded manual actions, full Windows239, browser session, BK execution or Moodle submission is inferred. Post-tag documentation/evidence commits leave the tag fixed. Final H5 assessment/index and per-member evidence will follow actual recovery and review.
