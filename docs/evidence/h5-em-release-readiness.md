# H5 EM integration and release-readiness record

**2026-12-06: readiness is not accepted.** The plan, tooling and corrected independent-data journey are integrated, but EM's exact integrated-candidate Windows journey failed its timestamp oracle. [Issue #52](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/52) records the reproduced finding for MK, with BK reviewing the correction. No operational tag/release or BK assessed recovery is claimed. [Current index](H5.md).

## Accepted identities and actual checks

Plan #48: MR approved `c61bd0cecb9ea0e9426a98a493d6349586c65923`, merged `d487c6c8b2993d49007099386d1bad11d3885407`. Tooling #49: EM approved `204b9f0e51463a5be7a565df65642c61bf6c6487`, merged `25c70d13356cb3426ed9a4ffe85cca7c483dacb5`. Corrected acceptance #50: BK approved `fc025ee884c9c1b4fba38c0178e2534123f9a3e9`, merged **`fd94aae684273c10de34e62f9952a1cedc359756`**. Exact review links are in the index.

The [integrated main CI](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47692921676) passed native SQLite, lint, **124 client +111 server =235 tests**, build and seven fresh-store smoke checks. Ubuntu Node24.22.3/npm11.19.1/SQLite3.53.4. This does not substitute for the separately failed Windows journey. BK preparation #51 remains changes-requested, not integrated and not an execution result.

On 2026-12-05, EM's [tooling review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/49#pullrequestreview-6205377806) recorded source inspection and Windows Node24.21.0/npm11.19.1/native SQLite3.53.4 execution at exact MR head: pinned install, native write/read, five recovery safety tests and build passed. A separately built exact-head artifact passed live CLI readiness/served identity, occupied-port unchanged-byte denial, literal Bug1/source checks, concurrent-operation denial, newline/IPC acknowledged shutdown and a fresh restored-app one-row write with source/backup/manifest/inherited sentinel digests preserved. Original script/output and synthetic copies are privately retained. This is agent-executed review evidence, not an inferred manual action, local full235 run, H4 rollback/return, browser check, timing observation, publication or BK post-release execution.

On 2026-12-06, EM prepared a fresh named environment and two clean detached artifacts, preserving that prior environment. Windows Node24.21.0/npm11.19.1/native SQLite3.53.4; both installs, native probes and builds exited0:

| Artifact | Exact source | Original command outputs |
| --- | --- | --- |
| Integrated candidate | `fd94aae684273c10de34e62f9952a1cedc359756` | [Install](captures/em-h5-2026-12-06/candidate-install.txt), [native write/read](captures/em-h5-2026-12-06/candidate-native.txt), [build](captures/em-h5-2026-12-06/candidate-build.txt). |
| Retained H4 | `c582623190951bcbbbd5bfab766d6aea89a2f672` | [Install](captures/em-h5-2026-12-06/h4-install.txt), [native write/read](captures/em-h5-2026-12-06/h4-native.txt), [build](captures/em-h5-2026-12-06/h4-build.txt), [artifact registration](captures/em-h5-2026-12-06/retained-artifact.json). |

Both prepared artifacts have the same schema, physical lock/config and build fingerprints (candidate registration in the failed output; retained registration linked above). The registry checks exact clean Git identity, compatible schema sources and served assets. Physical fingerprints can differ across platforms/checkouts, including line endings; this is not cross-platform byte-identical build evidence. Schema compatibility is supported for this prepared set; actual post-tag rollback/return still belongs to BK. Part I/early tags remain unchanged. The proposed `v1.0.0` remote tag was absent at the 2026-12-06 check; recheck it before publication.

## Failed integrated acceptance and focused diagnosis

Expected: the [corrected journey](../../scripts/verify-h5-acceptance.mjs) should verify the independent fixture, API writes/rejections, seven managed denials, fresh restore, planned write and unchanged operational objective. Actual command from the clean candidate:

```text
node scripts/verify-h5-acceptance.mjs <H5_ROOT> fd94aae684273c10de34e62f9952a1cedc359756
```

**Exit1**: `pre-rejection store: Bug 6 updated_at: 2026-12-06T19:55:58.833Z outside the request time window`, from `acceptance-expected-store.mjs` through journey line202. The initial independent fixture and valid source/create/read/update/read sequence succeeded. The managed child acknowledged stop/exit0, then the closed-store oracle failed. No measured latency samples or backup/restore stages were reached. [Full failed process output](captures/em-h5-2026-12-06/acceptance-failed.txt) contains JSON events plus the original assertion/stack; it is not labelled valid NDJSON.

A separate diagnostic used another explicit synthetic store; the failed acceptance store was untouched. Ten successful same-status Bug1 PUTs captured parent `Date.now()` before request and after response-body read, plus returned server `updatedAt`. **9/10 server timestamps were 1–2ms before parent earliest.** Example: earliest1796587119754, latest1796587119757, server1796587119753. Responses200 retained source result50 and shutdown acknowledged exit0. [Diagnostic source](captures/em-h5-2026-12-06/clock-probe.mjs), [all samples/stop](captures/em-h5-2026-12-06/clock-probe.ndjson).

This demonstrates that the strict cross-process wall-clock-window assumption fails on this environment. It does not identify a general Node/OS root cause, establish corrupt application data or turn failed acceptance into a pass. A same-process Date.now/new Date probe did not reproduce a discrepancy. Correction must retain generated timestamp validity/order, exact original receipt/persisted timestamp retention and the complete independent non-time oracle without deriving expected data from a restored target. No sleeps, retry-until-green or unverified arbitrary allowance is an accepted response. MK owns #52; BK reviews, then EM rechecks Windows on a fresh exact candidate.

MK's prior corrected Linux evidence remains valid in its scope: `6c10f7e980ff947e0278002089af2e25ac0eefa4`, 20/20 correct reads, p95 **1.857397ms**, fixed 5 warmups/20 sequential reads/250ms objective. [Original record](h5-mk-acceptance.md). Those results remain distinct from the failed Windows integration, which reached no measured samples. The objective stays unchanged.

## Dependency review, preserved evidence and next handoff

Fresh full and production audits each exited0 with **zero reported advisories** at capture on 2026-12-06. [Full](captures/em-h5-2026-12-06/audit-full.json), [production](captures/em-h5-2026-12-06/audit-production.json), [exit ledger](captures/em-h5-2026-12-06/command-exits.json). These are registry signals at capture, not unrestricted security certification. The supported runtime remains isolated IPv4 loopback/synthetic data; no authentication/public-hosting acceptance is established.

Original process outputs, manifests, clean worktrees, failed source, diagnostic store and retained artifact remain private and safe; no recursive cleanup or history/tag movement. [Capture manifest](captures/em-h5-2026-12-06/manifest.json) records original/published digests, encoding/newline normalization and home-prefix redaction. Source/observed data and assertions were not reconstructed. Published registrations contain placeholders and are evidence copies, not ownership inputs. To reproduce, use actual fresh root/registrations from the [runbook](../h5/runbook.md); the diagnostic reads a local `managed-environment.json` with that real root and requires a fresh unused `clock-probe` store name.

MR's concrete readiness review waits for a corrected independently checked candidate. This documentation's CI cannot override the recorded failure. BK must correct his checklist under MK review before executing the eventual actual tag: operational -> compatible retained H4 -> operational, and separately backup -> fresh target -> independent data/application validation. These are not inferred from EM/MR/MK provisional checks. Final H5 completion, per-person reproduction/explanation, non-author recovery limitation/response, prospective H6 need, Moodle submission and instructor grading remain unestablished until their actual evidence is linked.
