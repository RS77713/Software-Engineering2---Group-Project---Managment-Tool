# Actual command ledger — attempt 5

Date: 2026-12-07. Environment root is recorded in `root-attempt5.txt`; tool checkout SHA was `75c6f6260219addabe4d41539023d4fb3e5b3379`. The operational artifact was the peeled `v1.0.0` commit `4b412b36b35e28e7d37cd309573d8341ae3a9874`; retained H4 was `c582623190951bcbbbd5bfab766d6aea89a2f672`. All command exits below are captured in the corresponding `.exit` file or raw HTTP log. Empty stderr files are preserved as such.

## Setup and artifact gate

```sh
node scripts/h5-recovery.mjs init bk-h5-recovery-execution-2026-12-07-attempt5
node --version
npx --yes --package npm@11.19.1 npm --version
git worktree add --detach "$root/artifacts/h4" c582623190951bcbbbd5bfab766d6aea89a2f672
git worktree add --detach "$root/artifacts/candidate" 4b412b36b35e28e7d37cd309573d8341ae3a9874
(cd "$root/artifacts/h4" && npx --yes --package npm@11.19.1 npm ci)
(cd "$root/artifacts/h4" && npx --yes --package npm@11.19.1 npm run verify:sqlite)
(cd "$root/artifacts/h4" && npx --yes --package npm@11.19.1 npm run build)
(cd "$root/artifacts/candidate" && npx --yes --package npm@11.19.1 npm ci)
(cd "$root/artifacts/candidate" && npx --yes --package npm@11.19.1 npm run verify:sqlite)
(cd "$root/artifacts/candidate" && npx --yes --package npm@11.19.1 npm run build)
git -C "$root/artifacts/h4" rev-parse HEAD
git -C "$root/artifacts/h4" status --porcelain --untracked-files=all
git -C "$root/artifacts/candidate" rev-parse HEAD
git -C "$root/artifacts/candidate" status --porcelain --untracked-files=all
node scripts/h5-recovery.mjs register-artifact "$root" h4 c582623190951bcbbbd5bfab766d6aea89a2f672
node scripts/h5-recovery.mjs register-artifact "$root" candidate 4b412b36b35e28e7d37cd309573d8341ae3a9874
```

All preparation/build/registration commands exited 0. Captures: `h4-*-attempt5.*`, `candidate-*-attempt5.*`, `source-checks-attempt5.txt`, `register-*-attempt5.*`, and `versions-attempt5.txt`.

## A — retained operational → H4 → operational

```sh
node scripts/h5-recovery.mjs create-store "$root" retained
node scripts/h5-recovery.mjs inspect-store "$root" stores/retained
# Independent literal oracle compared inspect.logical with expectedStore(marker).
node scripts/h5-recovery.mjs backup "$root" stores/retained retained-safe
node scripts/h5-recovery.mjs run "$root" candidate stores/retained 0
curl -sS --fail-with-body "$base/api/health"
curl -sS --fail-with-body "$base/api/bugs/5"
curl -sS --fail-with-body "$base/api/bugs/1"
# Press Enter; stop acknowledgement and exit 0 are in the live transcript.
node scripts/h5-recovery.mjs inspect-store "$root" stores/retained
# Compare the entire closed logical state against the independent baseline.
node scripts/h5-recovery.mjs run "$root" h4 stores/retained 0
# Same three HTTP GETs, then press Enter and require acknowledged exit 0.
node scripts/h5-recovery.mjs inspect-store "$root" stores/retained
# Full closed-state comparison before returning to operational.
node scripts/h5-recovery.mjs run "$root" candidate stores/retained 0
# Same three HTTP GETs, then press Enter and require acknowledged exit 0.
node scripts/h5-recovery.mjs inspect-store "$root" stores/retained
# Full final closed-state comparison.
```

All commands/assertions exited 0. Per-stage HTTP and shutdown outputs are in `a1-*`, `a2-*`, `a3-*`; post-stop full manifests and oracle assertion exits are `a1-operational-after-stop-*`, `a2-h4-after-stop-*`, `a3-operational-after-stop-*`.

## B — independent source, backup, fresh restore, update

```sh
node scripts/h5-recovery.mjs create-store "$root" restore-source
node scripts/h5-recovery.mjs inspect-store "$root" stores/restore-source
# Compare every table/sequence/schema/integrity/FK with literal expectedStore(marker).
node scripts/h5-recovery.mjs backup "$root" stores/restore-source restore-safe
node scripts/h5-recovery.mjs restore "$root" restore-safe restored
node scripts/h5-recovery.mjs inspect-store "$root" restores/restored
# Compare restored logical data to both independent source oracle and manifest.
node scripts/h5-recovery.mjs run "$root" candidate restores/restored 0
curl -sS --fail-with-body "$base/api/bugs/1"
curl -sS --fail-with-body -X PUT -H 'Content-Type: application/json' \
  -d '{"title":"Synthetic restored defect","description":"Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent","severity":"Major","status":"in-progress","testCaseId":10}' \
  "$base/api/bugs/1"
curl -sS --fail-with-body "$base/api/bugs/1"
# Assert status 200, exact permitted fields, source links and original createdAt; then press Enter.
node scripts/h5-recovery.mjs inspect-store "$root" restores/restored
# Compare full closed DB to exact expected state plus Bug 1 title/status/updatedAt.
shasum -a 256 "$root/stores/restore-source/synthetic.sqlite"
shasum -a 256 "$root/backups/restore-safe/synthetic.sqlite"
shasum -a 256 "$root/backups/restore-safe/manifest.json"
```

All commands/assertions exited 0. Captures are `restore-*attempt5.*`, `b-bug1-*attempt5.*`, `b-restored-operational-live-attempt5.txt`, and `restore-protected-*attempt5.*`. HTTP records include status and curl exit; full closed-state JSON is emitted only after the stop acknowledgement.

## Fail-stopped earlier attempts

`attempt-1.txt`, `attempt-2.txt`, `h4-verify-sqlite-attempt3.*`, and `a1-operational-live.txt` preserve the early network, interrupted npm-wrapper, missing-install, and sandbox loopback `EPERM` failures. These attempts created no active recovery result and were not resumed. Their outcomes and the authorized fresh retry are described in the main evidence record.
