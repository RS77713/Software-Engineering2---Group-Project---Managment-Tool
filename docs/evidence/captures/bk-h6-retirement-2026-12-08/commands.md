# BK H6 retirement command ledger

Date: 2026-12-08 (Europe/Riga). Evidence branch: `codex/bk-h6-retirement`, based on `main`/release checkpoint `17bf937dbbed3725198096d015626b77cbebf31c`.

## Fresh checkout and README setup

The first preparation checkout (`/private/tmp/h6-clean-checkout`, later used as the evidence branch) had not yet had the README prerequisites installed. I mistakenly ran the H6 `init` command before completing the README Setup step. It exited 1 during ESM import with `ERR_MODULE_NOT_FOUND: better-sqlite3`; no CLI initialization ran. This was my setup omission, not a runbook defect. The exact attempted command, error and exit are preserved in [`init.stderr.txt`](init.stderr.txt) and [`init.exit`](init.exit). That checkout was not used for an assessed handover.

I then created a separate fresh tagged clone at `/private/tmp/h6-run-checkout-2` and completed the referenced README Setup before the helper call:

| Command | Result |
| --- | --- |
| `git clone --branch v1.0.1 --single-branch https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool.git /private/tmp/h6-run-checkout-2` | exit 0; checked out detached annotated tag at commit `17bf937dbbed3725198096d015626b77cbebf31c`. |
| `git fetch --tags --force` | exit 0. |
| `npx --yes --package npm@11.19.1 npm ci` in the tagged tooling checkout | exit 0; added 200 packages, audited 203, reported 0 vulnerabilities. npm emitted `Unknown env config "global-ignore-file". This will stop working in the next major version of npm.` The warning remains recorded and was not suppressed or assessed as harmless. |
| `npx --yes --package npm@11.19.1 npm run verify:sqlite` | exit 0; Node `v24.20.0`, SQLite `3.53.4`, `darwin-arm64` binding, write/read passed. |
| `node scripts/h5-recovery.mjs init h6-bk-2026-12-08` | exit 0; environment root `/private/var/folders/qd/svj04r_x0ss6sfjx_sbd5v5h0000gn/T/qa-h5-h6-bk-2026-12-08-PVwWlX`, id `ed2eae90-0c36-4559-a955-a1ecb1f378ee`. |
| `git worktree add --detach "$root/artifacts/h5-old" 4b412b36b35e28e7d37cd309573d8341ae3a9874` and H6 equivalent at `17bf937dbbed3725198096d015626b77cbebf31c` | exit 0 for each. |
| In each artifact worktree: `npx --yes --package npm@11.19.1 npm ci && npx --yes --package npm@11.19.1 npm run verify:sqlite && npx --yes --package npm@11.19.1 npm run build` | exit 0 for both; the initial H5 launch was then denied by the sandbox at `listen EPERM: operation not permitted 127.0.0.1`, exit 1, with no readiness record. See [`h5-old-runner.txt`](h5-old-runner.txt) and [`h5-old-runner.exit`](h5-old-runner.exit). That root was retained and not reused or inspected. |

OS and exact successful tagged checkout identity are in [`os.txt`](os.txt) and [`environment-identity.txt`](environment-identity.txt). The pinned-install/native/build outputs are [`tooling-npm-ci.txt`](tooling-npm-ci.txt), [`tooling-verify-sqlite.txt`](tooling-verify-sqlite.txt), [`h5-build-retry.txt`](h5-build-retry.txt) and [`h6-build-retry.txt`](h6-build-retry.txt), each with an adjacent exit file. Builds were from the clean registered SHAs; Vite created the expected production assets.

## Successful disposable environment

The first root's sandbox-only bind failure was preserved. A new named root was created for the actual handover; the old root was not reused:

- Root: `/private/var/folders/qd/svj04r_x0ss6sfjx_sbd5v5h0000gn/T/qa-h5-h6-bk2-2026-12-08-ZZxYl9`
- Environment ID: `bb7a9708-2876-4691-a3aa-32e9b88e9aba`
- H5: `4b412b36b35e28e7d37cd309573d8341ae3a9874`
- H6: `17bf937dbbed3725198096d015626b77cbebf31c`
- Store: `stores/retained`; backup: `backups/h6-safe`.

| Command/check | Result |
| --- | --- |
| `node scripts/h5-recovery.mjs init h6-bk2-2026-12-08` | exit 0; root and id above. |
| `git worktree add --detach "$root/artifacts/h5-old" "$h5_sha"`; same for `h6-replacement` and `$h6_sha` | exit 0 each. |
| `npm ci`, `npm run verify:sqlite`, `npm run build` using pinned npm in H5 worktree | exit 0 as a group; log [`h5-build-retry.txt`](h5-build-retry.txt). |
| Same three commands in H6 worktree | exit 0 as a group; log [`h6-build-retry.txt`](h6-build-retry.txt). |
| `node scripts/h5-recovery.mjs register-artifact "$root" h5-old "$h5_sha"`; H6 equivalent | exit 0 each; exact registrations in [`h5-registration-retry.json`](h5-registration-retry.json) and [`h6-registration-retry.json`](h6-registration-retry.json). |
| `node scripts/h5-recovery.mjs create-store "$root" retained` | exit 0; synthetic marker Bug 5. |
| `node scripts/h5-recovery.mjs inspect-store "$root" stores/retained` | exit 0; saved pre-switch full logical baseline. Literal H4 fixture, Bug #1 source-result/run links, marker, sequence, schema, integrity and FKs assertion exited 0; see [`fixture-check-retry.txt`](fixture-check-retry.txt). |
| `node scripts/h5-recovery.mjs backup "$root" stores/retained h6-safe` | exit 0. Preflight assertion exited 0; the backup image was rehashed and its SHA-256 was compared with the manifest's recorded digest and baseline store digest; all were `307bb341228a31d1de3b14562d3b8b39a55737b8f19d95480ffb55172d75d461`. The manifest's logical state matched the baseline. |
| `node scripts/h5-recovery.mjs run "$root" h5-old stores/retained 0` | Managed runner exit 0 after Enter; PID `55884`, `127.0.0.1:54642`, shutdown acknowledgement exit 0. Full output: [`h5-old-live.txt`](h5-old-live.txt), runner exit [`h5-old-live.exit`](h5-old-live.exit). |
| H5 reads: `/api/health`, `/api/release-info`, `/api/bugs/1` | HTTP 200, 404, 200 respectively; Bug #1 exactly equals the literal fixture, assertion exit 0. Status evidence: [`h5-old-http-statuses.txt`](h5-old-http-statuses.txt), exit [`h5-old-http-statuses.exit`](h5-old-http-statuses.exit). Bodies and headers are saved as `h5-old-*`; [`h5-old-bug1-assertion.txt`](h5-old-bug1-assertion.txt). |
| `curl --noproxy '*' --max-time 5 -sS -o /dev/null -w 'HTTP_CODE=%{http_code}\n' "$old_url/api/health"` after H5 stop | Expected and actual HTTP code `000`, curl exit 7; [`h5-old-listener-after-stop.txt`](h5-old-listener-after-stop.txt). |
| `mv "$root/launch/h5-old" "$root/evidence/h5-old.disabled"`; then invoke the runbook `launch_h6 h5-old` function | Move exit 0; disabled entry printed `Inactive launch entry: h5-old`, exit **66**, and produced no runner/readiness record. [`h5-old-disabled-launch.txt`](h5-old-disabled-launch.txt). |
| `launch_h6 h6-replacement 0` (runbook function, port 0) | Started H6 at `127.0.0.1:54719`, distinct from old port `54642`; PID `55944`, registered source SHA exactly H6 SHA. [`h6-replacement-live.txt`](h6-replacement-live.txt), runner exit [`h6-replacement-live.exit`](h6-replacement-live.exit). |
| H6 reads: `/api/health`, `/api/release-info`, `/api/bugs/1` | All HTTP 200. Release response had `Cache-Control: no-store` and `commitSha=17bf937dbbed3725198096d015626b77cbebf31c`. Bug #1 response was byte-identical to H5 and matched the literal fixture. Status evidence: [`h6-http-statuses.txt`](h6-http-statuses.txt), exit [`h6-http-statuses.exit`](h6-http-statuses.exit). [`replacement-assertions.txt`](replacement-assertions.txt), response bodies and headers saved as `h6-*`. |
| Chrome Home at `http://127.0.0.1:54719/` | Isolated Chrome profile; visible page text contained the full expected SHA and health `ok`; screenshot visually checked and saved as [`home.png`](home.png), extracted visible text in [`home-visible-text.txt`](home-visible-text.txt). Browser automation assertion exit 0. |
| Probe old H5 listener again while H6 ran | HTTP code `000`, curl exit 7; [`h5-old-listener-during-h6.txt`](h5-old-listener-during-h6.txt). |
| Press Enter in H6 runner; `node scripts/h5-recovery.mjs inspect-store "$root" stores/retained` after acknowledged stop | Runner exit 0, PID `55944`, shutdown acknowledgement exit 0, final database digest `32063ca5809571c440b7db959db40f0c3aaeac11b0263715a68d2b2a1525b93d`. Final logical state matched baseline; integrity `ok`, zero FK violations and `sqlite_sequence.bugs=5`. After shutdown, the backup image was rehashed and compared with both the manifest's recorded digest and baseline digest; its manifest logical state was compared with baseline. All comparisons matched and the backup remained unchanged. Both old and replacement source/build registrations still resolved and their built assets matched saved fingerprints. [`final-state-assertions.txt`](final-state-assertions.txt). |

The npm `global-ignore-file` warning occurred during successful installs and remains an unresolved warning; it is not represented as harmless or fixed. npm's install audit reported 0 vulnerabilities for those installs only.
