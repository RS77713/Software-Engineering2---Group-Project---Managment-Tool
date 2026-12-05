import assert from 'node:assert/strict'
import { once } from 'node:events'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import Database from 'better-sqlite3'
import { getBug } from '../bugs.js'
import { completeBugUpdate, releaseBugs, sourceLinkedBug, standaloneBug } from './fixtures/h4-v020-bugs.js'
import { openH4Fixture } from './support/h4-bug-adapters.js'

const inheritedTables = ['test_cases', 'suites', 'suite_test_cases', 'test_runs_v2', 'test_run_results', 'sqlite_sequence']
const rows = (db, table) => db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all()
function snapshot(db) {
  return {
    userVersion: db.pragma('user_version', { simple: true }),
    schemaVersion: db.pragma('schema_version', { simple: true }),
    schema: db.prepare('SELECT type, name, tbl_name, sql FROM sqlite_schema ORDER BY name').all(),
    inherited: Object.fromEntries(inheritedTables.map((table) => [table, rows(db, table)])),
    bugs: rows(db, 'bugs'),
  }
}

function stop(server) {
  return new Promise((resolve, reject) => server.close((error) => error ? reject(error) : resolve()))
}

test('v0.2.0 Bugs survive production HTTP edits and SQLite reopen without migration', async (t) => {
  const directory = mkdtempSync(join(tmpdir(), 'qa-h4-compatibility-'))
  const filename = join(directory, 'release.sqlite')
  const previousTestPath = process.env.TEST_DB_PATH
  let server
  let db
  t.after(async () => {
    try {
      if (server?.listening) await stop(server)
    } finally {
      if (db?.open) db.close()
      if (previousTestPath === undefined) delete process.env.TEST_DB_PATH
      else process.env.TEST_DB_PATH = previousTestPath
      rmSync(directory, { recursive: true, force: true })
      assert.ok(!existsSync(directory))
      t.diagnostic('Removed the test-owned SQLite directory after closing its connections.')
    }
  })

  const original = openH4Fixture(filename)
  let before
  try {
    before = snapshot(original)
    assert.equal(before.userVersion, 1)
    assert.deepEqual(original.pragma('foreign_key_check'), [])
  } finally { original.close() }

  process.env.TEST_DB_PATH = filename
  db = (await import('../db.js')).db
  const { default: app } = await import('../app.js')
  assert.deepEqual(snapshot(db), before)
  server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  const { address, family, port } = server.address()
  assert.equal(address, '127.0.0.1')
  assert.equal(family, 'IPv4')
  t.diagnostic('Production startup kept user_version 1, all schema entries, sequences and rows. HTTP bound to IPv4 loopback.')

  async function request(id, requestBody) {
    const options = requestBody === undefined
      ? {}
      : { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(requestBody) }
    const response = await fetch(`http://${address}:${port}/api/bugs/${id}`, { ...options, signal: AbortSignal.timeout(5000) })
    return { status: response.status, body: await response.json() }
  }
  const expectedBugs = new Map(releaseBugs.map((bug) => [bug.id, bug]))
  async function accept(expected, payload) {
    const response = await request(expected.id, payload)
    assert.equal(response.status, 200, JSON.stringify(response.body))
    const { updatedAt } = response.body.data
    assert.equal(new Date(updatedAt).toISOString(), updatedAt)
    const saved = { ...expected, updatedAt }
    assert.deepEqual(response.body, { success: true, data: saved, error: null })
    assert.deepEqual(await request(saved.id), { status: 200, body: response.body })
    expectedBugs.set(saved.id, saved)
    return saved
  }

  await t.test('reads expose all four literal legacy descriptions and do not write', async () => {
    for (const bug of releaseBugs) {
      assert.deepEqual(await request(bug.id), { status: 200, body: { success: true, data: bug, error: null } })
    }
    assert.deepEqual(snapshot(db), before)
  })

  await t.test('canonical text edit and raw title edit preserve the other saved content', async () => {
    const description = 'Steps: Open the synthetic screen\nExpected: The labelled form is visible\nActual: The form is absent'
    const edited = { ...sourceLinkedBug, description }
    await accept(edited, completeBugUpdate(sourceLinkedBug, { description }))
    const raw = releaseBugs[2]
    const retitled = { ...raw, title: 'Retitled raw legacy note' }
    await accept(retitled, completeBugUpdate(raw, { title: retitled.title }))
    assert.deepEqual(snapshot(db).inherited, before.inherited)
  })

  await t.test('invalid description, forbidden transition and invalid linked cases reject without writes', async (negative) => {
    const linked = expectedBugs.get(sourceLinkedBug.id)
    const omittedCase = completeBugUpdate(linked, { title: 'Must not persist' })
    delete omittedCase.testCaseId
    const attempts = [
      ['invalid description', 400, completeBugUpdate(linked, { description: ' \n ', status: 'in-progress' })],
      ['forbidden transition', 409, completeBugUpdate(linked, { status: 'closed', title: 'Must not persist' })],
      ['missing case', 409, omittedCase],
      ['null case', 409, completeBugUpdate(linked, { testCaseId: null })],
      ['different case', 409, completeBugUpdate(linked, { testCaseId: 20 })],
      ['malformed case', 400, completeBugUpdate(linked, { testCaseId: '10' })],
    ]
    for (const [label, status, payload] of attempts) {
      const beforeAttempt = snapshot(db)
      const response = await request(linked.id, payload)
      assert.equal(response.status, status, label)
      assert.deepEqual(Object.keys(response.body).sort(), ['data', 'error', 'success'])
      assert.equal(response.body.success, false)
      assert.equal(response.body.data, null)
      assert.ok(typeof response.body.error === 'string' && response.body.error.length > 0)
      assert.deepEqual(snapshot(db), beforeAttempt, label)
      negative.diagnostic(`${label}: HTTP ${response.status}, complete stored snapshot unchanged`)
    }
  })

  await t.test('standalone case replacement and omission/null clearing preserve Unicode text', async () => {
    const reassigned = await accept({ ...standaloneBug, testCaseId: 10 }, completeBugUpdate(standaloneBug, { testCaseId: 10 }))
    const omittedCase = completeBugUpdate(reassigned)
    delete omittedCase.testCaseId
    const unlinked = { ...standaloneBug, testCaseId: null }
    await accept(unlinked, omittedCase)
    const restored = await accept(standaloneBug, completeBugUpdate(unlinked, { testCaseId: 20 }))
    await accept(unlinked, completeBugUpdate(restored, { testCaseId: null }))
  })

  const afterWrites = snapshot(db)
  assert.deepEqual(afterWrites, { ...before, bugs: afterWrites.bugs })
  await stop(server)
  db.close()
  const reopened = new Database(filename, { readonly: true })
  try {
    assert.deepEqual(snapshot(reopened), afterWrites)
    assert.deepEqual(reopened.pragma('foreign_key_check'), [])
    for (const [id, expected] of expectedBugs) assert.deepEqual(getBug(reopened, id), expected)
  } finally { reopened.close() }
  t.diagnostic('Reopened the file read-only and recovered all four rows with their expected values and unchanged schema.')
})
