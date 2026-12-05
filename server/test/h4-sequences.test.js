import assert from 'node:assert/strict'
import { test } from 'node:test'
import { createFakeBugAdapter, createSqliteBugAdapter } from './support/h4-bug-adapters.js'
import {
  H4_INITIAL_STATUSES,
  H4_OPERATIONS,
  H4_SEQUENCE_BUDGET,
  assertAcceptedH4State,
  assertRejectedH4State,
  buildH4UpdatePayload,
  expectedH4Outcome,
  generateH4Sequences,
} from './h4-sequence-model.js'

const sourceLinked = (status) => ({
  id: 501,
  title: 'Defect',
  description: 'Steps: Open page\nExpected: Form appears\nActual: Blank page',
  severity: 'Major',
  status,
  testCaseId: 10,
  sourceResultId: 50,
  sourceRunId: 40,
  createdAt: '2026-12-05T00:00:00.000Z',
  updatedAt: '2026-12-05T00:00:00.000Z',
})

// A literal copy of the accepted criteria serves as a test-side check on the
// independent oracle's edges. No production transition map or validator used.
const contractEdges = {
  open: ['open', 'in-progress'],
  'in-progress': ['in-progress', 'open', 'resolved'],
  resolved: ['resolved', 'in-progress', 'closed'],
  closed: ['closed', 'open'],
}

test('H4 sequence budget enumerates 1,036 sequences and 2,904 operations per adapter', () => {
  const sequences = generateH4Sequences()
  assert.equal(H4_SEQUENCE_BUDGET.sequencesPerAdapter, 1036)
  assert.equal(H4_SEQUENCE_BUDGET.operationsPerAdapter, 2904)
  assert.equal(sequences.length, 1036)
  assert.equal(sequences.reduce((sum, sequence) => sum + sequence.operations.length, 0), 2904)

  const perInitial = new Map(H4_INITIAL_STATUSES.map((status) => [status, sequences.filter((item) => item.initialStatus === status)]))
  for (const status of H4_INITIAL_STATUSES) {
    const group = perInitial.get(status)
    assert.equal(group.length, 259)
    assert.deepEqual(
      [0, 1, 2, 3].map((length) => group.filter((item) => item.operations.length === length).length),
      [1, 6, 36, 216],
    )
    assert.equal(group.reduce((sum, item) => sum + item.operations.length, 0), 726)
  }
})

test('H4 sequence order and descriptors are deterministic', () => {
  const first = generateH4Sequences()
  const second = generateH4Sequences()
  assert.deepStrictEqual(first, second)
  assert.deepEqual(first.slice(0, 8).map(({ initialStatus, operations }) => ({
    initialStatus,
    word: operations.map((operation) => operation.kind === 'status' ? operation.status : operation.kind),
  })), [
    { initialStatus: 'open', word: [] },
    { initialStatus: 'open', word: ['open'] },
    { initialStatus: 'open', word: ['in-progress'] },
    { initialStatus: 'open', word: ['resolved'] },
    { initialStatus: 'open', word: ['closed'] },
    { initialStatus: 'open', word: ['invalid-title'] },
    { initialStatus: 'open', word: ['invalid-description'] },
    { initialStatus: 'open', word: ['open', 'open'] },
  ])
  assert.deepEqual([...new Set(H4_OPERATIONS.map((operation) => operation.kind))], [
    'status', 'invalid-title', 'invalid-description',
  ])
})

test('independent transition oracle matches the literal SL contract', () => {
  for (const [from, allowed] of Object.entries(contractEdges)) {
    for (const to of H4_INITIAL_STATUSES) {
      const current = sourceLinked(from)
      const expected = expectedH4Outcome(current, { kind: 'status', status: to })
      assert.equal(expected.accepted, allowed.includes(to), `${from} -> ${to}`)
      assert.equal(expected.preserveEntireRecord, !allowed.includes(to), `${from} -> ${to}`)
      assert.equal(expected.expectedEditable.status, allowed.includes(to) ? to : from)
    }
  }
})

test('invalid field descriptors keep status and other required fields in complete SL updates', () => {
  const current = sourceLinked('resolved')
  const invalidTitle = buildH4UpdatePayload(current, { kind: 'invalid-title', title: '' })
  const invalidDescription = buildH4UpdatePayload(current, { kind: 'invalid-description', description: '' })
  for (const payload of [invalidTitle, invalidDescription]) {
    assert.deepEqual(Object.keys(payload).sort(), ['description', 'severity', 'status', 'testCaseId', 'title'])
    assert.equal(payload.status, 'resolved')
    assert.equal(payload.testCaseId, 10)
    assert.equal(payload.severity, current.severity)
  }
  assert.equal(invalidTitle.title, '')
  assert.equal(invalidDescription.description, '')
  assert.equal(expectedH4Outcome(current, { kind: 'invalid-title', title: '' }).failureKind, 'validation')
  assert.equal(expectedH4Outcome(current, { kind: 'invalid-description', description: '' }).failureKind, 'validation')
})

test('record comparison ignores adapter clocks on success and includes them on rejection', () => {
  const before = sourceLinked('open')
  const accepted = expectedH4Outcome(before, { kind: 'status', status: 'in-progress' })
  const afterSuccess = { ...before, ...accepted.expectedEditable, updatedAt: 'a-different-adapter-clock' }
  assert.doesNotThrow(() => assertAcceptedH4State(before, afterSuccess, accepted.expectedEditable))

  const rejected = expectedH4Outcome(before, { kind: 'status', status: 'closed' })
  assert.equal(rejected.preserveEntireRecord, true)
  assert.doesNotThrow(() => assertRejectedH4State(before, { ...before }))
  assert.throws(() => assertRejectedH4State(before, { ...before, updatedAt: 'changed' }), /changed the stored SL record/)
})

for (const [label, createAdapter] of [
  ['production SQLite Bug functions', createSqliteBugAdapter],
  ['minimal in-memory fake', createFakeBugAdapter],
]) {
  test(`independent bounded sequences agree with ${label}`, (t) => {
    const adapter = createAdapter()
    t.after(() => adapter.close())
    let operations = 0
    let accepted = 0
    let rejectedTransition = 0
    let rejectedValidation = 0

    for (const sequence of generateH4Sequences()) {
      let current = adapter.reset({ status: sequence.initialStatus })
      assert.equal(current.status, sequence.initialStatus)
      assert.deepEqual(adapter.read(), current)

      for (const operation of sequence.operations) {
        const before = adapter.read()
        assert.deepEqual(before, current, `sequence ${sequence.index} began from unexpected state`)
        const expected = expectedH4Outcome(before, operation)
        const payload = buildH4UpdatePayload(before, operation)
        let response
        let error
        try {
          response = adapter.update(payload)
        } catch (caught) {
          error = caught
        }

        const after = adapter.read()
        operations += 1
        if (expected.accepted) {
          assert.equal(error, undefined, `sequence ${sequence.index} unexpectedly rejected ${JSON.stringify(operation)}`)
          assertAcceptedH4State(before, response, expected.expectedEditable)
          assert.deepEqual(after, response, 'adapter response must match its stored row')
          assertAcceptedH4State(before, after, expected.expectedEditable)
          accepted += 1
        } else {
          assert.ok(error, `sequence ${sequence.index} unexpectedly accepted ${JSON.stringify(operation)}`)
          assert.equal(error.status, expected.failureKind === 'validation' ? 400 : 409)
          assertRejectedH4State(before, after)
          if (expected.failureKind === 'validation') rejectedValidation += 1
          else rejectedTransition += 1
        }
        current = after
      }
    }

    assert.equal(operations, H4_SEQUENCE_BUDGET.operationsPerAdapter)
    assert.equal(accepted + rejectedTransition + rejectedValidation, operations)
    t.diagnostic(JSON.stringify({ adapter: label, sequences: H4_SEQUENCE_BUDGET.sequencesPerAdapter, operations, accepted, rejectedTransition, rejectedValidation }))
  })
}
