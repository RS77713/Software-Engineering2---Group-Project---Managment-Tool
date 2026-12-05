import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { createHash } from 'node:crypto'
import { once } from 'node:events'
import fs from 'node:fs'
import net from 'node:net'
import path from 'node:path'
import { createInterface } from 'node:readline'
import { pathToFileURL } from 'node:url'

const [root, candidateSha, records] = process.argv.slice(2)
const h4Sha = 'c582623190951bcbbbd5bfab766d6aea89a2f672'
const app = path.join(root, 'artifacts', 'candidate')
const tool = path.join(app, 'scripts', 'h5-recovery.mjs')
const {
  registerArtifact, createStore, inspectStore, startManaged, backupStore, restoreStore,
} = await import(pathToFileURL(tool))
const { completeBugUpdate, releaseBugs } = await import(pathToFileURL(path.join(app, 'server/test/fixtures/h4-v020-bugs.js')))
const log = (label, values) => console.log(JSON.stringify({ label, ...values }))
const digest = (file) => createHash('sha256').update(fs.readFileSync(file)).digest('hex')
const files = (directory) => Object.fromEntries(fs.readdirSync(directory).sort()
  .map((name) => [name, digest(path.join(directory, name))]))
const save = (name, value) => fs.writeFileSync(path.join(records, name), JSON.stringify(value, null, 2) + '\n', { flag: 'wx' })
const inspect = (store) => inspectStore({ root, store: store.store })

async function request(instance, route, init) {
  const res = await fetch(instance.url + route, { ...init, signal: AbortSignal.timeout(5000) })
  const body = await res.json()
  assert.equal(res.status, 200)
  assert.equal(body.success, true)
  assert.equal(body.error, null)
  return { status: res.status, data: body.data }
}

async function assertInstance(label, ready, artifact, store) {
  assert.deepEqual(ready.artifact, artifact)
  assert.deepEqual(ready.store, store)
  assert.deepEqual(ready.served, artifact.servedFiles)
  assert.equal(ready.address.address, '127.0.0.1')
  assert.equal(ready.databasePath, store.databasePath)
  assert.equal(ready.schemaVersion, 1)
  const health = await request(ready, '/api/health')
  assert.deepEqual(health.data, { status: 'ok' })
  const marker = await request(ready, `/api/bugs/${store.marker.bugId}`)
  assert.equal(marker.data.title, store.marker.title)
  const bugs = []
  for (const expected of releaseBugs) {
    const observed = await request(ready, `/api/bugs/${expected.id}`)
    assert.deepEqual(observed.data, expected)
    bugs.push(observed)
  }
  log(label, { ready, health, marker, bugs })
}

const h4 = await registerArtifact({ root, name: 'h4', sha: h4Sha })
const candidate = await registerArtifact({ root, name: 'candidate', sha: candidateSha })
assert.equal(h4.configSha256, candidate.configSha256)
assert.equal(h4.lockSha256, candidate.lockSha256)
assert.equal(h4.schemaSha256, candidate.schemaSha256)
log('registered retained artifacts', { h4, candidate, node: process.version, modules: process.versions.modules })

const sentinel = path.join(root, 'inherited-store-sentinel.sqlite')
fs.writeFileSync(sentinel, 'the runner must ignore this inherited store', { flag: 'wx' })
const inheritedHash = digest(sentinel)
process.env.HOST = '0.0.0.0'
process.env.DB_PATH = sentinel
process.env.TEST_DB_PATH = sentinel

const retained = await createStore({ root, name: 'retained' })
const baseline = await inspect(retained)
const retainedSafe = await backupStore({ root, store: retained.store, name: 'retained-safe' })
const retainedSafeBefore = files(path.dirname(retainedSafe.snapshotPath))

const bound = net.createServer()
bound.listen(0, '127.0.0.1')
await once(bound, 'listening')
const storeBefore = files(path.dirname(retained.databasePath))
try {
  await assert.rejects(startManaged({
    root, artifact: 'candidate', store: retained.store, port: bound.address().port,
  }), /EADDRINUSE/)
} finally {
  await new Promise((resolve) => bound.close(resolve))
}
assert.deepEqual(files(path.dirname(retained.databasePath)), storeBefore)
log('occupied port denied before writable import', { storeBefore, filesAfter: files(path.dirname(retained.databasePath)) })

// Use the documented CLI for the first candidate launch and stop it through stdin.
const cli = spawn(process.execPath, [tool, 'run', root, 'candidate', retained.store, '0'], {
  stdio: ['pipe', 'pipe', 'inherit'], env: process.env,
})
const cliClosed = once(cli, 'close')
const lines = createInterface({ input: cli.stdout })
const events = []
lines.on('line', (line) => events.push(JSON.parse(line)))
try {
  await Promise.race([
    once(lines, 'line', { signal: AbortSignal.timeout(25000) }),
    cliClosed.then(([code]) => { throw new Error(`CLI closed before readiness (${code})`) }),
  ])
  await assertInstance('candidate before rollback (CLI)', events[0], candidate, retained)
  await assert.rejects(inspect(retained), /already in use/)
  await assert.rejects(backupStore({ root, store: retained.store, name: 'live-denied' }), /already in use/)
  assert.equal(fs.existsSync(path.join(root, 'backups', 'live-denied')), false)
  log('active store denies concurrent inspect and backup', { backupDestinationCreated: false })
} finally {
  cli.stdin.end('\n')
  assert.deepEqual(await cliClosed, [0, null])
}
assert.equal(events[1].event, 'stopped')
assert.equal(events[1].exitCode, 0)
assert.deepEqual((await inspect(retained)).logical, baseline.logical)
log('candidate CLI acknowledged stop', events[1])

for (const [label, artifact] of [['H4 rollback', h4], ['candidate return', candidate]]) {
  const { logical, ...registered } = await inspect(retained)
  const instance = await startManaged({ root, artifact: artifact.name, store: retained.store })
  try {
    await assertInstance(label, instance.ready, artifact, registered)
  } finally {
    const stopped = await instance.stop()
    assert.equal(stopped.exitCode, 0)
    log(label + ' acknowledged stop', stopped)
  }
  assert.deepEqual((await inspect(retained)).logical, baseline.logical)
}
assert.deepEqual(files(path.dirname(retainedSafe.snapshotPath)), retainedSafeBefore)

const original = await createStore({ root, name: 'restore-source' })
const expected = await inspect(original)
save('source-manifest-before-backup.json', expected)
const sourceBefore = files(path.dirname(original.databasePath))
const saved = await backupStore({ root, store: original.store, name: 'restore-safe' })
const backupBefore = files(path.dirname(saved.snapshotPath))
const manifest = JSON.parse(fs.readFileSync(saved.manifestPath, 'utf8'))
save('backup-manifest.json', manifest)
assert.deepEqual(manifest.logical, expected.logical)
assert.equal(manifest.sha256, saved.sha256)
assert.equal(saved.sha256, backupBefore['synthetic.sqlite'])
const blocked = path.join(root, 'restores', 'companion-only')
fs.mkdirSync(blocked)
fs.writeFileSync(path.join(blocked, 'synthetic.sqlite-wal'), 'retained WAL sentinel')
const deniedBefore = files(blocked)
await assert.rejects(restoreStore({ root, backup: saved.backup, name: 'companion-only' }), { code: 'EEXIST' })
assert.deepEqual(files(blocked), deniedBefore)
log('companion-only restore denied', { before: deniedBefore, after: files(blocked) })

const restored = await restoreStore({ root, backup: saved.backup, name: 'fresh-restore' })
assert.notEqual(restored.databasePath, original.databasePath)
assert.deepEqual((await inspect(restored)).logical, expected.logical)
const instance = await startManaged({ root, artifact: candidate.name, store: restored.store })
let updated
try {
  await assertInstance('candidate on a separately restored store', instance.ready, candidate, restored)
  const change = completeBugUpdate(releaseBugs[0], { title: 'Synthetic restored defect', status: 'in-progress' })
  updated = await request(instance.ready, '/api/bugs/1', {
    method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(change),
  })
  assert.deepEqual(updated.data, { ...releaseBugs[0], ...change, updatedAt: updated.data.updatedAt })
  assert.notEqual(updated.data.updatedAt, releaseBugs[0].updatedAt)
  const reread = await request(instance.ready, '/api/bugs/1')
  assert.deepEqual(reread, updated)
  log('restored Bug write and read-back', { request: change, updated, reread })
} finally {
  log('restored store acknowledged stop', await instance.stop())
}
const after = await inspect(restored)
const expectedAfter = structuredClone(expected.logical)
Object.assign(expectedAfter.rows.bugs[0], {
  title: updated.data.title, status: updated.data.status, updated_at: updated.data.updatedAt,
})
assert.deepEqual(after.logical, expectedAfter)
assert.deepEqual((await inspect(original)).logical, expected.logical)
assert.deepEqual(files(path.dirname(original.databasePath)), sourceBefore)
assert.deepEqual(files(path.dirname(saved.snapshotPath)), backupBefore)
assert.equal(digest(sentinel), inheritedHash)
assert.equal(fs.existsSync(path.join(root, '.h5-active')), false)
save('restored-store-after-write.json', after)
log('closed restore and retained data verified', {
  sourceBefore, sourceAfter: files(path.dirname(original.databasePath)),
  backupBefore, backupAfter: files(path.dirname(saved.snapshotPath)),
  restored: restored.store, persisted: after.logical.rows.bugs[0],
  inheritedSentinelBefore: inheritedHash, inheritedSentinelAfter: digest(sentinel),
  lockReleased: true, sourceAndBackupRetained: true,
})
