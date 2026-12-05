import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { test } from 'node:test'
import Database from 'better-sqlite3'
import {
  backupStore, createEnvironment, createStore, inspectStore, restoreStore, startManaged,
} from '../../scripts/h5-recovery.mjs'
import { releaseBugs } from './fixtures/h4-v020-bugs.js'

function environment(t) {
  const { root } = createEnvironment('recovery-test')
  t.after(() => fs.rmSync(root, { recursive: true }))
  return root
}

function sha256(file) {
  return createHash('sha256').update(fs.readFileSync(file)).digest('hex')
}

function fileSet(directory) {
  return fs.readdirSync(directory).sort().map((name) => [name, sha256(path.join(directory, name))])
}

test('explicit H5 fixture preserves v0.2.0 data and makes a consistent fresh backup and restore', async (t) => {
  const root = environment(t)
  const created = await createStore({ root, name: 'origin' })
  const original = await inspectStore({ root, store: created.store })
  const { logical, marker } = original
  assert.equal(logical.schemaVersion, 1)
  assert.deepEqual(logical.integrity, [{ integrity_check: 'ok' }])
  assert.deepEqual(logical.foreignKeyViolations, [])
  assert.deepEqual(logical.rows.test_cases.map((row) => row.id), [10, 20])
  assert.deepEqual(logical.rows.suites.map((row) => row.id), [30])
  assert.deepEqual(logical.rows.test_runs_v2.map((row) => row.id), [40])
  assert.deepEqual(logical.rows.test_run_results.map(({ id, run_id, test_case_id, result }) => [
    id, run_id, test_case_id, result,
  ]), [[50, 40, 10, 'failed']])
  assert.deepEqual(logical.rows.bugs.slice(0, 4).map(({ id, description, test_case_id, source_result_id }) => [
    id, description, test_case_id, source_result_id,
  ]), releaseBugs.map(({ id, description, testCaseId, sourceResultId }) => [
    id, description, testCaseId, sourceResultId,
  ]))
  assert.equal(logical.rows.bugs[4].title, marker.title)
  assert.deepEqual(logical.rows.sqlite_sequence, [
    { name: 'test_cases', seq: 20 }, { name: 'suites', seq: 30 }, { name: 'test_runs_v2', seq: 40 },
    { name: 'test_run_results', seq: 50 }, { name: 'bugs', seq: 5 },
  ])
  const originalFiles = fileSet(path.dirname(created.databasePath))
  const backup = await backupStore({ root, store: created.store, name: 'safe' })
  const backupFiles = fileSet(path.dirname(backup.snapshotPath))
  const manifest = JSON.parse(fs.readFileSync(backup.manifestPath, 'utf8'))
  assert.equal(manifest.sha256, sha256(backup.snapshotPath))
  assert.deepEqual(manifest.logical, logical)
  const restored = await restoreStore({ root, backup: backup.backup, name: 'separate' })
  assert.notEqual(restored.databasePath, created.databasePath)
  assert.deepEqual(restored.marker, marker)
  assert.deepEqual((await inspectStore({ root, store: restored.store })).logical, logical)
  assert.deepEqual(fileSet(path.dirname(created.databasePath)), originalFiles)
  assert.deepEqual(fileSet(path.dirname(backup.snapshotPath)), backupFiles)
  t.diagnostic('Cases 10/20, suite 30, run 40, result 50, Bugs 1–5, schema, integrity, foreign keys and sequences match')
})

test('managed startup denies missing, substituted, empty and incompatible stores before writing', async (t) => {
  const root = environment(t)
  const store = 'stores/selected'
  const selection = { root, store, artifact: 'unused' }
  const parent = path.join(root, 'stores')
  const evidence = path.join(root, 'evidence')
  const registration = path.join(evidence, 'store-stores-selected.json')
  const namesBefore = fs.readdirSync(parent)
  await assert.rejects(startManaged(selection), /Missing or linked file/)
  assert.deepEqual(fs.readdirSync(parent), namesBefore)
  assert.deepEqual(fileSet(evidence), [])

  const original = await createStore({ root, name: 'selected' })
  const wrong = await createStore({ root, name: 'different' })
  const directory = path.dirname(original.databasePath)
  const originalBytes = fs.readFileSync(original.databasePath)
  fs.renameSync(original.databasePath, path.join(directory, 'saved.sqlite'))
  const assertUnchanged = async (reason) => {
    const before = fileSet(directory)
    const registered = fileSet(evidence)
    await assert.rejects(startManaged(selection), reason)
    assert.deepEqual(fileSet(directory), before)
    assert.deepEqual(fileSet(evidence), registered)
  }
  await assertUnchanged(/Missing or linked file/)
  fs.renameSync(path.join(directory, 'saved.sqlite'), original.databasePath)
  fs.copyFileSync(wrong.databasePath, original.databasePath)
  await assertUnchanged(/differs from its last registered closed state/)
  fs.writeFileSync(original.databasePath, '')
  await assertUnchanged(/non-empty closed SQLite/)
  fs.writeFileSync(original.databasePath, originalBytes)
  for (const change of ['PRAGMA user_version = 0', 'CREATE TABLE unexpected (id INTEGER)']) {
    fs.writeFileSync(original.databasePath, originalBytes)
    const db = new Database(original.databasePath, { fileMustExist: true })
    try {
      db.exec(change)
    } finally {
      db.close()
    }
    // Give the negative fixture a matching digest to exercise schema validation itself.
    fs.writeFileSync(registration, JSON.stringify({ ...original, digest: sha256(original.databasePath) }))
    await assertUnchanged(/Incompatible store schema/)
  }
  t.diagnostic('Denied selections preserved the store and registration directory entries and complete file digests')
})

test('a live companion file makes a retained store ineligible for startup and backup', async (t) => {
  const root = environment(t)
  const { store, databasePath } = await createStore({ root, name: 'busy' })
  const directory = path.dirname(databasePath)
  fs.writeFileSync(databasePath + '-wal', 'retained companion sentinel')
  const before = fileSet(directory)
  await assert.rejects(startManaged({ root, store, artifact: 'unused' }), /without SQLite companion files/)
  await assert.rejects(backupStore({ root, store, name: 'unused' }), /without SQLite companion files/)
  assert.deepEqual(fileSet(directory), before)
  assert.deepEqual(fs.readdirSync(path.join(root, 'backups')), [])
})

test('backup and restore deny empty, companion-only, traversing and linked destinations', async (t) => {
  const root = environment(t)
  const { store, databasePath } = await createStore({ root, name: 'origin' })
  const saved = await backupStore({ root, store, name: 'safe' })
  const sourceBefore = fileSet(path.dirname(databasePath))
  const backupBefore = fileSet(path.dirname(saved.snapshotPath))
  const outside = path.join(root, 'sentinel')
  fs.mkdirSync(outside)
  fs.writeFileSync(path.join(outside, 'keep.txt'), 'outside the store, inside the test environment')
  const outsideBefore = fileSet(outside)
  for (const [area, operation] of [
    ['backups', (name) => backupStore({ root, store, name })],
    ['restores', (name) => restoreStore({ root, backup: saved.backup, name })],
  ]) {
    const parent = path.join(root, area)
    const empty = path.join(parent, 'empty')
    const occupied = path.join(parent, 'occupied')
    fs.mkdirSync(empty)
    fs.mkdirSync(occupied)
    for (const suffix of ['-wal', '-shm', '-journal']) {
      fs.writeFileSync(path.join(occupied, 'synthetic.sqlite' + suffix), suffix)
    }
    fs.symlinkSync(outside, path.join(parent, 'linked'), 'junction')
    const before = fileSet(occupied)
    const namesBefore = fs.readdirSync(parent)
    for (const name of ['empty', 'occupied', 'linked']) {
      await assert.rejects(operation(name), { code: 'EEXIST' })
    }
    await assert.rejects(operation('../sentinel'), /Use an owned name/)
    assert.deepEqual(fs.readdirSync(parent), namesBefore)
    assert.deepEqual(fileSet(empty), [])
    assert.deepEqual(fileSet(occupied), before)
    assert.deepEqual(fileSet(outside), outsideBefore)
  }
  assert.deepEqual(fileSet(path.dirname(databasePath)), sourceBefore)
  assert.deepEqual(fileSet(path.dirname(saved.snapshotPath)), backupBefore)
  t.diagnostic('Both operations preserved empty, companion-only and link targets, the sentinel, source and backup')
})

test('missing sources and malformed, mismatched and corrupt backups never allocate a restored store', async (t) => {
  const root = environment(t)
  await assert.rejects(backupStore({ root, store: 'stores/missing', name: 'unused' }), /Missing or linked file/)
  assert.deepEqual(fs.readdirSync(path.join(root, 'backups')), [])
  const { store } = await createStore({ root, name: 'origin' })
  const { backup, manifestPath, snapshotPath } = await backupStore({ root, store, name: 'canary' })
  const tryRestore = () => restoreStore({ root, backup, name: 'unallocated' })
  const originalManifest = fs.readFileSync(manifestPath, 'utf8')
  fs.writeFileSync(manifestPath, '{invalid')
  await assert.rejects(tryRestore(), SyntaxError)
  const manifest = JSON.parse(originalManifest)
  manifest.logical.rows.bugs[0].title = 'mismatched expected content'
  fs.writeFileSync(manifestPath, JSON.stringify(manifest))
  await assert.rejects(tryRestore(), /pre-recorded logical manifest/)
  fs.writeFileSync(manifestPath, originalManifest)
  fs.appendFileSync(snapshotPath, 'corrupted backup bytes')
  const corrupted = fileSet(path.dirname(snapshotPath))
  await assert.rejects(tryRestore(), /Backup digest does not match/)
  assert.deepEqual(fileSet(path.dirname(snapshotPath)), corrupted)
  assert.deepEqual(fs.readdirSync(path.join(root, 'restores')), [])
})
