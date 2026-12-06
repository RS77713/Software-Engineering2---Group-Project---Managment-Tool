import assert from 'node:assert/strict'
import { releaseBugs } from '../../server/test/fixtures/h4-v020-bugs.js'
import schema from './acceptance-expected-schema.json' with { type: 'json' }

const h4Date = '2020-01-01'
const markerDate = '2026-12-05T00:00:00.000Z'

function bugRow(bug) {
  return {
    id: bug.id, title: bug.title, description: bug.description, severity: bug.severity, status: bug.status,
    test_case_id: bug.testCaseId, source_result_id: bug.sourceResultId,
    created_at: bug.createdAt, updated_at: bug.updatedAt,
  }
}

// H4 rows and schema come from the checked-in v0.2.0 fixture specifications.
// The only H5 additions are the explicit create-store marker and the journey's Bug 6.
export function expectedStore(marker, bug) {
  assert.equal(marker.bugId, 5)
  assert.match(marker.title, /^H5 fixture [a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/)
  const bugs = [...releaseBugs.map(bugRow), bugRow({
    id: 5, title: marker.title, description: 'Synthetic retained store marker', severity: 'Minor', status: 'open',
    testCaseId: null, sourceResultId: null, createdAt: markerDate, updatedAt: markerDate,
  })]
  if (bug) {
    assert.equal(bug.id, 6)
    bugs.push(bugRow(bug))
  }
  return {
    schemaVersion: 1,
    schema,
    integrity: [{ integrity_check: 'ok' }],
    foreignKeyViolations: [],
    rows: {
      test_cases: [
        {
          id: 10, title: 'Synthetic source case [Core]', preconditions: null, steps: '["open"]',
          expected_result: 'Visible form', severity: 'Major', status: 'ready', created_at: h4Date, updated_at: h4Date,
        },
        {
          id: 20, title: 'Synthetic alternate case [Core]', preconditions: null, steps: '["inspect"]',
          expected_result: 'Visible result', severity: 'Minor', status: 'ready', created_at: h4Date, updated_at: h4Date,
        },
      ],
      suites: [
        { id: 30, name: 'Synthetic suite', feature: 'Core', status: 'ready', created_at: h4Date, updated_at: h4Date },
      ],
      suite_test_cases: [
        { suite_id: 30, test_case_id: 10, sort_order: 0 },
        { suite_id: 30, test_case_id: 20, sort_order: 1 },
      ],
      test_runs_v2: [
        {
          id: 40, suite_id: 30, status: 'failed', pass_count: 0, fail_count: 1, skip_count: 0,
          start_time: h4Date, end_time: null, created_by: 'synthetic tester',
        },
      ],
      test_run_results: [
        { id: 50, run_id: 40, test_case_id: 10, result: 'failed', duration_ms: null, notes: null },
      ],
      bugs,
      sqlite_sequence: [
        { name: 'test_cases', seq: 20 },
        { name: 'suites', seq: 30 },
        { name: 'test_runs_v2', seq: 40 },
        { name: 'test_run_results', seq: 50 },
        { name: 'bugs', seq: bug ? 6 : 5 },
      ],
    },
  }
}

function assertTimestampInWindow(value, { earliest, latest }, label) {
  const time = Date.parse(value)
  assert(Number.isFinite(time), `${label}: expected an ISO timestamp, got ${value}`)
  assert.equal(new Date(time).toISOString(), value, label)
  assert(time >= earliest && time <= latest, `${label}: ${value} outside the request time window`)
}

export function assertExpectedStore(actual, expected, label) {
  const { rows, ...metadata } = actual
  const { rows: expectedRows, ...expectedMetadata } = expected
  assert.deepEqual(metadata, expectedMetadata, `${label}: schema and integrity`)
  assert.deepEqual(Object.keys(rows).sort(), Object.keys(expectedRows).sort(), `${label}: table names`)
  for (const [table, wanted] of Object.entries(expectedRows)) {
    assert.equal(rows[table].length, wanted.length, `${label}: ${table} row count`)
    for (const [index, row] of rows[table].entries()) {
      const expectedRow = wanted[index]
      const compared = { ...row }
      if (table === 'bugs' && expectedRow.id === 6) {
        // The caller records these time bounds independently around each HTTP write.
        for (const column of ['created_at', 'updated_at']) {
          assertTimestampInWindow(row[column], expectedRow[column], `${label}: Bug 6 ${column}`)
          compared[column] = expectedRow[column]
        }
      }
      assert.deepEqual(compared, expectedRow, `${label}: ${table} row ${index + 1}`)
    }
  }
}
