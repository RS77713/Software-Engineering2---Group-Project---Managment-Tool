# H5 managed recovery runbook

Use synthetic data and a dedicated temporary environment. Use the [pinned Node 24 and npm 11.19.1 setup](../../README.md#setup). The commands below use a POSIX shell. On Windows, the same Node commands and forward-slash store references work with PowerShell variables or Git Bash. Keep the tooling checkout available throughout the rehearsal.

## Prepare and identify the two artifacts

Set `CANDIDATE` to the full assessed SHA. For the later release rehearsal, use the SHA resolved from the reviewed operational tag. Record the tag and its peeled SHA separately. Use the retained H4 delivery commit for the rollback build.

```sh
tool="$PWD/scripts/h5-recovery.mjs"
H4=c582623190951bcbbbd5bfab766d6aea89a2f672
CANDIDATE='FULL_REVIEWED_SHA'
root="$(node "$tool" init h5-recovery | node -p "JSON.parse(require('node:fs').readFileSync(0,'utf8')).root")"

git worktree add --detach "$root/artifacts/h4" "$H4"
git worktree add --detach "$root/artifacts/candidate" "$CANDIDATE"
(cd "$root/artifacts/h4" && npm ci && npm run verify:sqlite && npm run build)
(cd "$root/artifacts/candidate" && npm ci && npm run verify:sqlite && npm run build)
node "$tool" register-artifact "$root" h4 "$H4"
node "$tool" register-artifact "$root" candidate "$CANDIDATE"
```

Save both registrations. They record the checked-out SHA, lockfile, runtime config, schema and build fingerprints. Each start revalidates the clean checkout and build, binds an available loopback port and verifies that the HTTP entry page and compiled entry script match the registered build.

## Switch application versions with one retained store

```sh
node "$tool" create-store "$root" retained
node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-before.json"
node "$tool" backup "$root" stores/retained retained-safe
node "$tool" run "$root" candidate stores/retained 0
```

From a second terminal, set `base` to the current readiness `url` and `marker` to the readiness `store.marker.bugId`. Check the status, marker title and linked Bug on that instance. Bug 1 must have case 10, result 50, run 40 and the canonical reproduction text from the [v0.2.0 fixture](../../server/test/fixtures/h4-v020-bugs.js). Save the responses and compare with the pre-run record.

```sh
curl --fail-with-body "$base/api/health"
curl --fail-with-body "$base/api/bugs/$marker"
curl --fail-with-body "$base/api/bugs/1"
```

Press Enter in the runner terminal and save the `stopped` record with exit code 0. Start H4 with the same retained store and repeat the three reads using its new readiness URL, then stop it. Return to the candidate and repeat the reads and shutdown once more.

```sh
node "$tool" run "$root" h4 stores/retained 0
node "$tool" run "$root" candidate stores/retained 0
node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-after.json"
```

Check that all three startups reported the same registered store and the intended artifact. A missing, changed or incompatible closed store is refused before writable startup. Switching application versions preserves the registered store.

## Restore to a different store and check a write

Create a separate source fixture. Save its logical manifest before backup. The fixture has cases 10 and 20, suite 30, run 40, failed result 50, the four earlier Bug records and a per-store marker. Compare these with the literal fixture expectations, including the source association and SQLite sequences in the fixture SQL.

```sh
node "$tool" create-store "$root" restore-source
node "$tool" inspect-store "$root" stores/restore-source > "$root/evidence/restore-before.json"
node "$tool" backup "$root" stores/restore-source restore-safe
node "$tool" restore "$root" restore-safe restored
node "$tool" inspect-store "$root" restores/restored > "$root/evidence/restore-after.json"
node -e 'const fs=require("node:fs"),a=require("node:assert/strict");const read=p=>JSON.parse(fs.readFileSync(p));a.deepEqual(read(process.argv[2]).logical,read(process.argv[3]).logical);console.log("Restored schema, rows, sequences, integrity and foreign keys match")' \
  "$root/evidence/restore-before.json" "$root/evidence/restore-after.json"
node "$tool" run "$root" candidate restores/restored 0
```

In the second terminal, set `base` to the restored instance's readiness URL. Submit a complete Bug update through the real app and read it back.

```sh
curl --fail-with-body -X PUT -H 'Content-Type: application/json' \
  -d '{"title":"Synthetic restored defect","description":"Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent","severity":"Major","status":"in-progress","testCaseId":10}' \
  "$base/api/bugs/1"
curl --fail-with-body "$base/api/bugs/1"
```

Expect HTTP 200, the new title and status, case 10, result 50 and run 40. Stop cleanly, inspect the restored store again, and check that only the expected Bug fields changed. Check the original closed-store digest and the backup/manifest file digests against the saved pre-write values. The restored store has its own path and registration.

## Retention and failure handling

- Each environment allows one managed operation or running instance at a time. Stop through Enter or the JavaScript helper's `stop()` and retain the acknowledgement. It closes HTTP and verifies a truncated WAL checkpoint, DELETE journal mode, the closed database and its refreshed registration.
- Copy only a sealed synthetic store with a rollback-journal header, matching registered digest and zero companion files. The backup captures the complete closed image used for its logical manifest. Backup and restore use exclusive directory and file creation. An existing empty directory or any companion-only directory stays occupied.
- If an operation fails after reserving a destination, preserve it for inspection and choose a new name. After an interrupted run, keep the suspect store for inspection. A verified backup can be restored to a fresh destination when the environment is quiescent and unlocked. An orphaned ownership lock requires operator inspection before reuse.
- Keep both worktrees, the safe copies and evidence through the independent check. When retention is finished, verify the paths against the environment marker and remove only the created worktrees with `git worktree remove "$root/artifacts/h4"` and `git worktree remove "$root/artifacts/candidate"`. Retain the data and evidence until the team has recorded its cleanup decision.

The [managed helper module](../../scripts/h5-recovery.mjs) exports `startManaged({ root, artifact, store, port })`, returning `{ ready, stop }`. Port 0 is the default. The other helpers and CLI arguments are listed by `node scripts/h5-recovery.mjs --help` and in the [MK/BK handoff](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/45#issuecomment-7441764488).

## H6 maintenance handover and test target retirement

The maintenance release `v1.0.1` adds the full verified running commit to Home in the managed synthetic profile. Home displays “Release identity unavailable” on the H5 server or when the identity cannot be verified. Health and navigation are independent of this read. The SHA identifies the registered source. Checking the readiness record also verifies the served build. Use the existing H5 recovery procedures for backup and restoration. [Change request](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/58) · [Verification and ownership](../evidence/h6-em-handover.md).

### Prepare a clean checkout and a disposable target

Clone the team's repository into a fresh directory, fetch tags and check out the published `v1.0.1` tag detached. Compare the resolved commit with the GitHub release. The repository and tagged source are publicly readable. Use your own collaborator account for evidence PRs and request access from EM if needed. Keep credentials and personal data out of captures.

```sh
git clone https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool.git h6-clean-checkout
cd h6-clean-checkout
git fetch --tags
git switch --detach v1.0.1
git status --porcelain
node --version
npm --version

tool="$PWD/scripts/h5-recovery.mjs"
old_sha="$(git rev-parse 'v1.0.0^{commit}')"
new_sha="$(git rev-parse 'v1.0.1^{commit}')"
printf 'H5 %s\nH6 %s\n' "$old_sha" "$new_sha"
root="$(node "$tool" init h6-retirement | node -p "JSON.parse(require('node:fs').readFileSync(0,'utf8')).root")"
git worktree add --detach "$root/artifacts/h5-old" "$old_sha"
git worktree add --detach "$root/artifacts/h6-replacement" "$new_sha"
(cd "$root/artifacts/h5-old" && npm ci && npm run verify:sqlite && npm run build)
(cd "$root/artifacts/h6-replacement" && npm ci && npm run verify:sqlite && npm run build)
node "$tool" register-artifact "$root" h5-old "$old_sha" > "$root/evidence/h5-registration.json"
node "$tool" register-artifact "$root" h6-replacement "$new_sha" > "$root/evidence/h6-registration.json"
node "$tool" create-store "$root" retained
node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-before.json"
node "$tool" backup "$root" stores/retained h6-safe > "$root/evidence/backup.json"
```

Use the pinned Node and npm versions above. Stop setup if a command fails. Confirm the tooling checkout is clean and its HEAD matches `new_sha`. Keep both detached artifact checkouts, their builds and registrations, the synthetic store and its backup. Use the [fixture](../../server/test/fixtures/h4-v020-bugs.js) to check the initial Bug #1 data independently. Record case 10, result 50, run 40, the exact reproduction text and the initial status.

### Start, retire and verify

Use this launch setup only inside the new disposable root. A launch entry names one registered artifact. Run each target in the first terminal and read it from a second terminal. Save each readiness record and use its actual loopback URL in the second terminal.

```sh
mkdir "$root/launch"
printf '%s\n' h5-old > "$root/launch/h5-old"
printf '%s\n' h6-replacement > "$root/launch/h6-replacement"

launch_h6() {
  (
    entry="$root/launch/$1"
    if [ ! -f "$entry" ]; then
      printf 'Inactive launch entry: %s\n' "$1" >&2
      exit 66
    fi
    IFS= read -r artifact < "$entry" || exit 65
    node "$tool" run "$root" "$artifact" stores/retained "${2:-0}"
  )
}

launch_h6 h5-old
```

For `h5-old`, record HTTP 200 on `/api/health`, HTTP 404 on `/api/release-info` and HTTP 200 for `/api/bugs/1` with the expected fixture. Save the original Bug response for comparison. Press Enter in the first terminal, save the acknowledged stop with exit code 0, and record the old URL. Probe that same URL with the commands below. Expect curl exit 7 and HTTP code `000`, which indicate that the local port refuses the connection.

```sh
# Set old_url to the loopback URL from the h5-old readiness record.
curl --noproxy '*' --max-time 5 -sS -o /dev/null -w '%{http_code}\n' "$old_url/api/health"
printf 'old_listener_exit=%s\n' "$?"
```

After confirming the stop and closed listener, move the old entry to the evidence directory. Keep both artifact registrations and leave the old build in its checkout. Save the result of invoking the original entry.

```sh
mv "$root/launch/h5-old" "$root/evidence/h5-old.disabled"
launch_h6 h5-old
printf 'old_launch_exit=%s\n' "$?"
```

Expect exit 66 from the disabled entry, with no readiness record for it. If that check fails, stop and inspect before continuing. Then run `launch_h6 h6-replacement` and verify that its listener differs from the original URL. If port 0 selected the old port, stop the replacement cleanly and pass a different available port as the second argument to `launch_h6` before recording results.

From the second terminal, save replacement HTTP status and bodies for `/api/health`, `/api/release-info` and `/api/bugs/1`. Record the release-info `Cache-Control` header. Expect HTTP 200 on all three, `no-store` on release-info, the complete Bug #1 response equal to the old response, and the full `commitSha` equal to `new_sha`. Open the replacement Home in a browser and compare the displayed full commit with `new_sha`. Keep one screenshot showing the commit and health. Probe the old URL again while the replacement runs and save the result.

Stop the replacement through Enter, verify exit code 0 and save the final closed logical state.

```sh
node "$tool" inspect-store "$root" stores/retained > "$root/evidence/retained-after.json"
node -e 'const fs=require("node:fs"),a=require("node:assert/strict");const read=p=>JSON.parse(fs.readFileSync(p));a.deepEqual(read(process.argv[2]).logical,read(process.argv[3]).logical);console.log("Closed logical store matches")' \
  "$root/evidence/retained-before.json" "$root/evidence/retained-after.json"
node -e 'const fs=require("node:fs"),h=require("node:crypto"),a=require("node:assert/strict");const b=JSON.parse(fs.readFileSync(process.argv[2]));const m=JSON.parse(fs.readFileSync(b.manifestPath));a.equal(h.createHash("sha256").update(fs.readFileSync(b.snapshotPath)).digest("hex"),b.sha256);a.equal(m.sha256,b.sha256);a.deepEqual(m.logical,JSON.parse(fs.readFileSync(process.argv[3])).logical);console.log("Retained backup digest and logical state match")' \
  "$root/evidence/backup.json" "$root/evidence/retained-before.json"
git rev-parse 'v1.0.0^{commit}' 'v1.0.1^{commit}'
git -C "$root/artifacts/h5-old" rev-parse HEAD
```

Record the old and replacement names, full SHAs and listener URLs, environment ID, expected versus actual outputs and the retained build and backup locations. Confirm the old source and compiled files still exist at the recorded registered path. H5's accepted restore exercise covers restoration. Apply the retention and failure handling above if any step fails and retain the original captures.
