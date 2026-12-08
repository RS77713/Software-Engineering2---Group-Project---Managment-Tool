import assert from 'node:assert/strict'
import fs from 'node:fs'
import { releaseBugs } from '../../../../server/test/fixtures/h4-v020-bugs.js'

const [manifestPath, receiptPath] = process.argv.slice(2)
const manifest = JSON.parse(fs.readFileSync(manifestPath, 'utf8'))
const receipt = JSON.parse(fs.readFileSync(receiptPath, 'utf8'))
const logical = manifest.logical
const results = logical.rows.test_run_results
const actual = logical.rows.bugs.slice(0, 4).map((bug) => ({
  id: bug.id,
  title: bug.title,
  description: bug.description,
  severity: bug.severity,
  status: bug.status,
  testCaseId: bug.test_case_id,
  sourceResultId: bug.source_result_id,
  sourceRunId: bug.source_result_id == null
    ? null
    : results.find((result) => result.id === bug.source_result_id)?.run_id ?? null,
  createdAt: bug.created_at,
  updatedAt: bug.updated_at,
}))

assert.deepEqual(actual, releaseBugs)
assert.equal(logical.schemaVersion, 1)
assert.deepEqual(logical.integrity, [{ integrity_check: 'ok' }])
assert.deepEqual(logical.foreignKeyViolations, [])
assert.equal(logical.rows.sqlite_sequence.find((row) => row.name === 'bugs')?.seq, 5)
assert.deepEqual(logical.rows.bugs[4], {
  id: 5,
  title: receipt.marker.title,
  description: 'Synthetic retained store marker',
  severity: 'Minor',
  status: 'open',
  test_case_id: null,
  source_result_id: null,
  created_at: '2026-12-05T00:00:00.000Z',
  updated_at: '2026-12-05T00:00:00.000Z',
})
console.log('PASS: literal Bugs 1–4, Bug #1 case/result/run links, marker Bug 5, schema, sequence, integrity and foreign keys')
