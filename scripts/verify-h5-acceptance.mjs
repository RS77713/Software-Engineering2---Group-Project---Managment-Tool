import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs/promises'
import path from 'node:path'
import { performance } from 'node:perf_hooks'
import { pathToFileURL } from 'node:url'
import { completeBugUpdate, sourceLinkedBug } from '../server/test/fixtures/h4-v020-bugs.js'
import { assertExpectedStore, expectedStore } from './h5/acceptance-expected-store.mjs'

// Run against a clean, built artifact in an MR-owned H5 temporary environment.
const [root, sha] = process.argv.slice(2)
assert(root && /^[a-f0-9]{40}$/.test(sha), 'Usage: node scripts/verify-h5-acceptance.mjs ROOT FULL_SHA')
const artifact = 'candidate'
const store = 'stores/acceptance'
const modules = path.join(root, 'artifacts', artifact, 'scripts/h5-recovery.mjs')
const { registerArtifact, createStore, inspectStore, startManaged, backupStore, restoreStore } =
  await import(pathToFileURL(modules).href)

const source = { testCaseId: 10, sourceResultId: 50, sourceRunId: 40 }
const original = {
  id: 6,
  title: 'H5 synthetic missing confirmation',
  description: 'Steps: Open Résumé\nSubmit the form\nExpected: Show a confirmation\nActual: The form stays open',
  severity: 'Major',
  status: 'open',
  ...source,
}
const updated = {
  ...original,
  description: 'Steps: Open Résumé\nSubmit the form\nExpected: Show a confirmation\nActual: Café form stays open 🧪',
  status: 'in-progress',
}
const createPayload = {
  title: original.title, description: original.description, severity: 'Major', sourceResultId: 50,
}
const updatePayload = {
  title: updated.title, description: updated.description, severity: 'Major',
  status: 'in-progress', testCaseId: 10,
}
const bugRoute = '/api/bugs/6'

function record(event, data) {
  console.log(JSON.stringify({ event, ...data }))
}

async function request(url, route, method = 'GET', body) {
  const start = performance.now()
  let status = null
  let text
  try {
    const response = await fetch(url + route, {
      method,
      redirect: 'error',
      signal: AbortSignal.timeout(5000),
      ...(body === undefined ? {} : {
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(body),
      }),
    })
    status = response.status
    text = await response.text()
    const ms = performance.now() - start
    try {
      return { status, ms, body: JSON.parse(text) }
    } catch (error) {
      return { status, ms, text, error: error.message }
    }
  } catch (error) {
    return { status, ms: performance.now() - start, error: error.message }
  }
}

function assertSuccess(result, status, data) {
  assert.equal(result.status, status)
  assert.deepEqual(result.body, { success: true, data, error: null })
}

async function check(url, route, method, body, label) {
  const result = await request(url, route, method, body)
  record(label, { method, route, input: body, ...result })
  return result
}

async function timedWrite(url, route, method, body, label) {
  const earliest = Date.now()
  const result = await check(url, route, method, body, label)
  return { result, window: { earliest, latest: Date.now() } }
}

function timestamps(result) {
  const { createdAt, updatedAt } = result.body.data
  for (const timestamp of [createdAt, updatedAt]) {
    assert.equal(new Date(timestamp).toISOString(), timestamp)
  }
  assert(updatedAt >= createdAt)
  return { createdAt, updatedAt }
}

async function withStore(selectedStore, action) {
  const { ready, stop } = await startManaged({ root, artifact, store: selectedStore, port: 0 })
  record('ready', ready)
  try {
    assert.equal(ready.artifact.sourceSha, sha)
    assert.equal(ready.store.store, selectedStore)
    assert.equal(new URL(ready.url).hostname, '127.0.0.1')
    return await action(ready.url)
  } finally {
    const stopped = await stop()
    record('stopped', stopped)
    assert.equal(stopped.exitCode, 0)
  }
}

async function measure(url, expected) {
  const samples = []
  for (const [phase, count] of [['warmup', 5], ['measured', 20]]) {
    for (let sample = 1; sample <= count; sample += 1) {
      const result = await request(url, bugRoute)
      let correct = true
      let mismatch
      try {
        assertSuccess(result, 200, expected)
      } catch (error) {
        correct = false
        mismatch = error.message
      }
      record('read-sample', { phase, sample, correct, mismatch, ...result })
      if (phase === 'measured') samples.push({ ms: result.ms, correct })
    }
  }
  const p95Ms = samples.map(({ ms }) => ms).sort((a, b) => a - b)[Math.ceil(0.95 * samples.length) - 1]
  const correct = samples.filter((sample) => sample.correct).length
  const summary = { correct, count: samples.length, p95Ms, targetMs: 250 }
  record('operational-summary', summary)
  return summary
}

async function fingerprint(file) {
  const stat = await fs.lstat(file).catch((error) => {
    if (error.code !== 'ENOENT') throw error
  })
  if (!stat) return null
  if (stat.isSymbolicLink()) return { link: await fs.readlink(file) }
  if (!stat.isDirectory()) {
    return { sha256: createHash('sha256').update(await fs.readFile(file)).digest('hex') }
  }
  const names = (await fs.readdir(file)).sort()
  return Object.fromEntries(await Promise.all(names.map(async (name) =>
    [name, await fingerprint(path.join(file, name))])))
}

async function denied(label, input, pattern, action, watched) {
  const snapshot = () => Promise.all(watched.map(async (file) => ({ file, state: await fingerprint(file) })))
  const before = await snapshot()
  let error
  try {
    await action()
  } catch (caught) {
    error = caught
  }
  const after = await snapshot()
  record('denied', { label, input, error: error?.message, before, after })
  assert.match(error?.message ?? '', pattern)
  assert.deepEqual(after, before)
}

record('artifact', await registerArtifact({ root, name: artifact, sha }))
const createdStore = await createStore({ root, name: 'acceptance' })
record('explicit-store-creation', createdStore)
const initialExpected = expectedStore(createdStore.marker)
assertExpectedStore((await inspectStore({ root, store })).logical, initialExpected, 'initial fixture')
record('initial-fixture-matches-oracle', { expected: initialExpected })
record('expected-bugs', { original, updated })

const { saved, expected } = await withStore(store, async (url) => {
  const run = await check(url, '/api/test-runs/40', 'GET', undefined, 'source-run')
  assert.equal(run.status, 200)
  assert.equal(run.body.success, true)
  assert.equal(run.body.data.id, 40)
  const result = run.body.data.results.find(({ id }) => id === 50)
  const { id, runId, testCaseId, result: outcome } = result
  assert.deepEqual({ id, runId, testCaseId, outcome }, { id: 50, runId: 40, testCaseId: 10, outcome: 'failed' })

  const { result: creation, window: createdAt } = await timedWrite(url, '/api/bugs', 'POST', createPayload, 'created')
  assert.equal(creation.status, 201)
  const createdTimes = timestamps(creation)
  assert.equal(createdTimes.createdAt, createdTimes.updatedAt)
  const created = { ...original, ...createdTimes }
  assertSuccess(creation, 201, created)
  assertSuccess(await check(url, bugRoute, 'GET', undefined, 'created-read'), 200, created)

  const { result: update, window: updatedAt } = await timedWrite(url, bugRoute, 'PUT', updatePayload, 'updated')
  assert.equal(update.status, 200)
  const updatedTimes = timestamps(update)
  const saved = { ...updated, createdAt: createdTimes.createdAt, updatedAt: updatedTimes.updatedAt }
  assertSuccess(update, 200, saved)
  assertSuccess(await check(url, bugRoute, 'GET', undefined, 'updated-read'), 200, saved)
  return { saved, expected: expectedStore(createdStore.marker, { ...updated, createdAt, updatedAt }) }
})

const before = await inspectStore({ root, store })
assertExpectedStore(before.logical, expected, 'pre-rejection store')
const savedRow = before.logical.rows.bugs.at(-1)
assert.equal(savedRow.created_at, saved.createdAt)
assert.equal(savedRow.updated_at, saved.updatedAt)
record('pre-rejection-store', before)
const operational = await withStore(store, async (url) => {
  assertSuccess(await check(url, bugRoute, 'GET', undefined, 'retained-reopen-read'), 200, saved)
  const { description, ...incomplete } = updatePayload
  for (const [label, input, status] of [
    ['missing-description', incomplete, 400],
    ['readonly-source-run', { ...updatePayload, sourceRunId: 40 }, 400],
    ['changed-linked-case', { ...updatePayload, testCaseId: 20 }, 409],
    ['forbidden-transition', { ...updatePayload, status: 'closed' }, 409],
  ]) {
    const rejection = await check(url, bugRoute, 'PUT', input, label)
    assert.equal(rejection.status, status)
    assert.equal(typeof rejection.body.error, 'string')
    assert(rejection.body.error.length > 0)
    assert.deepEqual(rejection.body, { success: false, data: null, error: rejection.body.error })
    assertSuccess(await check(url, bugRoute, 'GET', undefined, `unchanged-${label}`), 200, saved)
  }
  return measure(url, saved)
})
const after = await inspectStore({ root, store })
record('post-rejection-store', after)
assert.deepEqual(after.logical, before.logical)

record('pre-backup-oracle', { expected })
assertExpectedStore(after.logical, expected, 'pre-backup store')
record('pre-backup-store-matches-oracle', { store })
const backup = await backupStore({ root, store, name: 'safe' })
assertExpectedStore(JSON.parse(await fs.readFile(backup.manifestPath, 'utf8')).logical, expected, 'backup manifest')
record('fresh-backup', backup)
const stores = path.join(root, 'stores')
const backups = path.join(root, 'backups')
const restores = path.join(root, 'restores')
const evidence = path.join(root, 'evidence')
const watched = [stores, backups, restores, evidence]
const wrong = await createStore({ root, name: 'wrong' })
record('wrong-store-original-registration', wrong)
// Replace the bytes of a registered file with a different valid synthetic store.
await fs.writeFile(wrong.databasePath, await fs.readFile(createdStore.databasePath))
const reopen = (name) => async () => {
  const instance = await startManaged({ root, artifact, store: name, port: 0 })
  await instance.stop()
}
await denied('missing store', 'stores/missing', /Missing or linked file/,
  reopen('stores/missing'), watched)
await denied('substituted registered store', 'stores/wrong', /differs from its last registered closed state/,
  reopen('stores/wrong'), watched)

const sentinel = path.join(root, 'boundary-sentinel')
await fs.mkdir(sentinel)
await fs.writeFile(path.join(sentinel, 'keep.txt'), 'H5 owned boundary sentinel\n')
await denied('outside backup area', '../boundary-sentinel', /Use an owned name/,
  () => backupStore({ root, store, name: '../boundary-sentinel' }), [...watched, sentinel])
const outside = await createStore({ root, name: 'outside-marker' })
await fs.symlink(path.dirname(outside.databasePath), path.join(restores, 'linked'), 'junction')
await denied('linked restore destination', 'restores/linked', /EEXIST/,
  () => restoreStore({ root, backup: 'safe', name: 'linked' }), [...watched, sentinel])

await fs.mkdir(path.join(backups, 'occupied'))
await fs.mkdir(path.join(restores, 'occupied'))
for (const suffix of ['-wal', '-shm', '-journal']) {
  await fs.writeFile(path.join(restores, 'occupied', `synthetic.sqlite${suffix}`), `H5 sentinel ${suffix}\n`)
}
await denied('occupied empty backup directory', 'backups/occupied', /EEXIST/,
  () => backupStore({ root, store, name: 'occupied' }), watched)
await denied('occupied companion-only restore directory', 'restores/occupied', /EEXIST/,
  () => restoreStore({ root, backup: 'safe', name: 'occupied' }), watched)

const damaged = await backupStore({ root, store, name: 'damaged-manifest' })
const manifest = JSON.parse(await fs.readFile(damaged.manifestPath, 'utf8'))
await fs.writeFile(damaged.manifestPath, JSON.stringify({ ...manifest, sha256: '0'.repeat(64) }))
await denied('mismatched backup manifest', 'damaged-manifest → restores/refused', /Invalid backup manifest identity/,
  () => restoreStore({ root, backup: 'damaged-manifest', name: 'refused' }), watched)

const originalFiles = [path.dirname(createdStore.databasePath), path.dirname(backup.snapshotPath)]
const safeBefore = await Promise.all(originalFiles.map(fingerprint))
const restored = await restoreStore({ root, backup: 'safe', name: 'fresh' })
const restoredBefore = await inspectStore({ root, store: restored.store })
record('fresh-restore-before-write', restoredBefore)
assert.notEqual(restored.databasePath, createdStore.databasePath)
assertExpectedStore(restoredBefore.logical, expected, 'restored store before write')
assert.deepEqual(restoredBefore.logical, after.logical)
record('restored-store-matches-oracle', { store: restored.store })
const restoredWrite = await withStore(restored.store, async (url) => {
  assertSuccess(await check(url, bugRoute, 'GET', undefined, 'restored-read'), 200, saved)
  const payload = { ...updatePayload, status: 'resolved' }
  const { result: update, window } = await timedWrite(url, bugRoute, 'PUT', payload, 'restored-update')
  assert.equal(update.status, 200)
  const expected = { ...saved, status: 'resolved', updatedAt: timestamps(update).updatedAt }
  assertSuccess(update, 200, expected)
  assertSuccess(await check(url, bugRoute, 'GET', undefined, 'restored-updated-read'), 200, expected)
  return { window, updatedAt: expected.updatedAt }
})
const restoredAfter = await inspectStore({ root, store: restored.store })
const restoredExpected = structuredClone(expected)
const lastBug = restoredExpected.rows.bugs.at(-1)
lastBug.status = 'resolved'
lastBug.updated_at = restoredWrite.window
record('restored-store-after-write', restoredAfter)
assertExpectedStore(restoredAfter.logical, restoredExpected, 'restored store after write')
// The oracle bounds the generated timestamps. Also require exact receipt values on disk.
const restoredRow = restoredAfter.logical.rows.bugs.at(-1)
assert.equal(restoredRow.created_at, saved.createdAt)
assert.equal(restoredRow.updated_at, restoredWrite.updatedAt)

const control = await restoreStore({ root, backup: 'safe', name: 'oracle-control' })
const controlBefore = await inspectStore({ root, store: control.store })
assertExpectedStore(controlBefore.logical, expected, 'negative control before write')
const changedTitle = 'H5 oracle control changed an H4 Bug title'
await withStore(control.store, async (url) => {
  const payload = completeBugUpdate(sourceLinkedBug, { title: changedTitle })
  const result = await check(url, '/api/bugs/1', 'PUT', payload, 'negative-control-update')
  assert.equal(result.status, 200)
  assert.equal(result.body.data.title, changedTitle)
})
const controlAfter = await inspectStore({ root, store: control.store })
assert.equal(controlAfter.logical.rows.bugs[0].title, changedTitle)
assert.throws(() => assertExpectedStore(controlAfter.logical, expected, 'negative control'), (error) => {
  assert.equal(error.code, 'ERR_ASSERTION')
  assert.match(error.message, /^negative control: bugs row 1/)
  record('negative-control-rejected', {
    error: error.message, expected: error.expected, actual: error.actual,
    integrity: controlAfter.logical.integrity, foreignKeyViolations: controlAfter.logical.foreignKeyViolations,
  })
  return true
})
const safeAfter = await Promise.all(originalFiles.map(fingerprint))
record('original-and-backup-after-restore', { files: originalFiles, before: safeBefore, after: safeAfter })
assert.deepEqual(safeAfter, safeBefore)
assert.equal(operational.correct, 20)
assert(operational.p95Ms <= operational.targetMs, 'Measured p95 exceeded 250 ms')
record('pass', { sha })
