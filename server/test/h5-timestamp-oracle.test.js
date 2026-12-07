import assert from 'node:assert/strict'
import fs from 'node:fs'
import { test } from 'node:test'
import Database from 'better-sqlite3'
import { createEnvironment, createStore, inspectStore } from '../../scripts/h5-recovery.mjs'
import { assertExpectedStore, bugTimestamps, expectedStore } from '../../scripts/h5/acceptance-expected-store.mjs'
import { inEnvironment } from '../../scripts/h5/ownership.mjs'
import { recordClosedStore } from '../../scripts/h5/stores.mjs'

const receipt = {
  id: 6, title: 'H5 synthetic missing confirmation',
  description: 'Steps: Open Résumé\nSubmit the form\nExpected: Show a confirmation\nActual: Café form stays open 🧪',
  severity: 'Major', status: 'in-progress', testCaseId: 10, sourceResultId: 50, sourceRunId: 40,
  createdAt: '2026-12-06T19:58:39.746Z', updatedAt: '2026-12-06T19:58:39.753Z',
}

async function closedFixture(t) {
  const { root } = createEnvironment('timestamp-oracle-test')
  t.after(() => fs.rmSync(root, { recursive: true }))
  const created = await createStore({ root, name: 'source' })
  await inEnvironment(root, (environment) => {
    const db = new Database(created.databasePath, { fileMustExist: true })
    try {
      db.prepare(`INSERT INTO bugs (title, description, severity, status, test_case_id,
        source_result_id, created_at, updated_at) VALUES (?, ?, 'Major', 'in-progress', 10, 50, ?, ?)`)
        .run('H5 synthetic missing confirmation',
          'Steps: Open Résumé\nSubmit the form\nExpected: Show a confirmation\nActual: Café form stays open 🧪',
          '2026-12-06T19:58:39.746Z', '2026-12-06T19:58:39.753Z')
    } finally {
      db.close()
    }
    recordClosedStore(environment, created.store, created)
  })
  return inspectStore({ root, store: created.store })
}

test('H5 accepts matching server timestamps that precede the verifier clock', async (t) => {
  const { logical, marker } = await closedFixture(t)
  // EM's fixed diagnostic sample 2: the PUT receipt precedes request start by 1 ms.
  t.mock.method(Date, 'now', () => 1796587119754)
  const times = bugTimestamps(receipt)
  assert.equal(Date.now() - Date.parse(times.updatedAt), 1)
  assertExpectedStore(logical, expectedStore(marker, { ...receipt, ...times }), 'skewed-clock store')
})

test('H5 requires canonical UTC timestamps and creation/update ordering', () => {
  assert.throws(() => bugTimestamps({ ...receipt, updatedAt: 'invalid' }), /updatedAt: expected a valid timestamp/)
  assert.throws(() => bugTimestamps({ ...receipt, updatedAt: '2026-12-06T19:58:40Z' }), /canonical UTC ISO 8601/)
  assert.throws(() => bugTimestamps({ ...receipt, updatedAt: '2026-02-30T00:00:00.000Z' }), /canonical UTC ISO 8601/)
  assert.throws(() => bugTimestamps({ ...receipt, updatedAt: '2026-12-06T19:58:39.745Z' }), /at or after createdAt/)
})

test('H5 rejects either valid persisted timestamp when it differs from the receipt by one millisecond', async (t) => {
  const { logical, marker } = await closedFixture(t)
  const expected = expectedStore(marker, { ...receipt, ...bugTimestamps(receipt) })
  for (const [column, value] of [
    ['created_at', '2026-12-06T19:58:39.747Z'],
    ['updated_at', '2026-12-06T19:58:39.754Z'],
  ]) {
    const altered = structuredClone(logical)
    altered.rows.bugs[5][column] = value
    assert.throws(() => assertExpectedStore(altered, expected, 'timestamp mismatch'), {
      code: 'ERR_ASSERTION', message: /^timestamp mismatch: bugs row 6/,
    })
  }
})

test('H5 rejects a change to an independent H4 fixture value with matching timestamps', async (t) => {
  const { logical, marker } = await closedFixture(t)
  const expected = expectedStore(marker, { ...receipt, ...bugTimestamps(receipt) })
  logical.rows.test_run_results[0].result = 'passed'
  assert.throws(() => assertExpectedStore(logical, expected, 'H4 mismatch'), {
    code: 'ERR_ASSERTION', message: /^H4 mismatch: test_run_results row 1/,
  })
})
