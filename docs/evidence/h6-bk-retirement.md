# BK H6 release retirement verification

## Result

On 2026-12-08, I followed the tagged [`v1.0.1` H6 handover procedure](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/blob/v1.0.1/docs/h5/runbook.md#h6-maintenance-handover-and-test-target-retirement) from a fresh tagged clone with a new named synthetic environment. The intended replacement source was `17bf937dbbed3725198096d015626b77cbebf31c`; H5 `v1.0.0` was `4b412b36b35e28e7d37cd309573d8341ae3a9874`.

The successful run used macOS 27.0.1, arm64, Node `v24.20.0`, and task-local npm `11.19.1` via `npx --yes --package npm@11.19.1 npm`. The global npm was `12.0.2`. The fresh tooling checkout was clean at the `v1.0.1` SHA. Both detached artifacts completed `npm ci`, native SQLite write/read verification and production build. Exact commands, outputs and exits are in [`commands.md`](captures/bk-h6-retirement-2026-12-08/commands.md); environment and registrations are saved in that capture directory.

## Handover observations

The named successful environment was `h6-bk2-2026-12-08`, id `bb7a9708-2876-4691-a3aa-32e9b88e9aba`. The retained `stores/retained` database matched the literal H4 fixture and pre-switch Bug #1, including test case 10, result 50, run 40, exact description, schema version 1, sequence 5, integrity `ok`, zero FK violations and marker Bug 5. Backup `backups/h6-safe` was created before startup. I rehashed the backup SQLite image and compared the result with both the backup manifest's recorded digest and the baseline store digest; all were `307bb341228a31d1de3b14562d3b8b39a55737b8f19d95480ffb55172d75d461`. I also compared the manifest's logical state with the baseline; they matched.

| Check | Expected | Actual |
| --- | --- | --- |
| Old release | Start registered H5 and retain Bug #1 response | H5 `4b412b36b35e28e7d37cd309573d8341ae3a9874` served health HTTP 200, release-info HTTP 404, Bug #1 HTTP 200 on `127.0.0.1:54642`; complete Bug #1 response exactly matched the fixture. Runner PID `55884` acknowledged Enter shutdown with exit 0. |
| Old listener | After stop, old URL refuses connections | Probe of `127.0.0.1:54642` returned HTTP code `000`, curl exit 7. After H6 started, the old listener probe again returned `000`, exit 7. |
| Disabled launch entry | The old launch entry is unavailable separately from listener shutdown | Moved `launch/h5-old` to `evidence/h5-old.disabled`; invoking the runbook launcher for `h5-old` printed `Inactive launch entry: h5-old` and exited 66, with no readiness record. |
| Replacement | Start a distinct H6 listener and compare Home/release SHA | H6 ran at `127.0.0.1:54719`, distinct from port 54642. Health HTTP 200. Release-info HTTP 200, `Cache-Control: no-store`, full `commitSha` exactly `17bf937dbbed3725198096d015626b77cbebf31c`. Chrome Home visibly showed that full SHA and health `ok`; see [screenshot](captures/bk-h6-retirement-2026-12-08/home.png) and [visible text](captures/bk-h6-retirement-2026-12-08/home-visible-text.txt). |
| Bug #1 | New response equals saved old response and literal fixture | H6 Bug #1 HTTP 200; complete JSON response was byte-identical to H5 and exactly matched the fixture, including status, description, case/result/run links and timestamps. |
| Old build and backup retention | Keep old registration/build and backup accessible | Final assertions resolved both registered source SHAs and all recorded built assets at their original artifact paths, matching the registered fingerprints. After shutdown I rehashed the backup image, compared it with the manifest's recorded digest and the baseline store digest, and compared the manifest's logical state with baseline. All comparisons matched; digest `307bb341228a31d1de3b14562d3b8b39a55737b8f19d95480ffb55172d75d461`. |
| Replacement shutdown/store | Acknowledge stop, then compare full closed state | H6 PID `55944` acknowledged Enter shutdown with exit 0; stopped digest `32063ca5809571c440b7db959db40f0c3aaeac11b0263715a68d2b2a1525b93d`. Only after the acknowledgement did I inspect SQLite. All logical rows and schema matched the pre-switch baseline; integrity was `ok`, FK violations were zero and `sqlite_sequence.bugs=5`. |

The complete body/header files, runner transcripts, before/after manifests, assertions and per-command exits are in [`captures/bk-h6-retirement-2026-12-08/`](captures/bk-h6-retirement-2026-12-08/). The replacement server was stopped, and the isolated Chrome profile was closed after the Home capture. The retained root and both builds remain available for MK's review; no cleanup or release action was performed.

## Preserved preparation failures and limits

Two non-result attempts are kept distinct. First, I mistakenly invoked `init` in a fresh checkout before doing the README Setup install; it failed on missing `better-sqlite3`. After noticing the runbook's README Setup prerequisite, I used a separate fresh tagged clone, installed and verified its tooling dependencies, then proceeded. This was my setup omission, not a runbook defect. Second, the first isolated root's H5 bind was blocked by the default sandbox (`listen EPERM`); it produced no readiness record and was retained without reuse. The successful A/B handover used a new root and explicit loopback access. Neither failed attempt is counted as a handover result.

Successful installs reported npm's warning: `Unknown env config "global-ignore-file". This will stop working in the next major version of npm.` The warning remains unresolved; I do not claim it is harmless or fixed. npm reported 0 vulnerabilities in those install runs only.

This verifies the synthetic local handover on this macOS/Node environment. It does not establish a public deployment, personal-data handling or a cross-platform guarantee. The replacement and old build were both retained; the PR is for MK's review, not merge or release.
