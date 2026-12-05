import assert from 'node:assert/strict'

// Independent H4 oracle: copied from the accepted transition contract, never
// imported from server/bugs.js or any adapter implementation.
export const H4_INITIAL_STATUSES = Object.freeze([
  'open',
  'in-progress',
  'resolved',
  'closed',
])

const STATUS_ORDER = H4_INITIAL_STATUSES
export const H4_OPERATIONS = Object.freeze([
  ...STATUS_ORDER.map((status) => Object.freeze({ kind: 'status', status })),
  Object.freeze({ kind: 'invalid-title', title: '' }),
  Object.freeze({ kind: 'invalid-description', description: '' }),
])

const ALLOWED_NEXT = Object.freeze({
  open: Object.freeze(['open', 'in-progress']),
  'in-progress': Object.freeze(['in-progress', 'open', 'resolved']),
  resolved: Object.freeze(['resolved', 'in-progress', 'closed']),
  closed: Object.freeze(['closed', 'open']),
})

export const H4_SEQUENCE_BUDGET = Object.freeze({
  maxLength: 3,
  sequencesPerAdapter: H4_INITIAL_STATUSES.length * (1 + 6 + 6 ** 2 + 6 ** 3),
  operationsPerAdapter: H4_INITIAL_STATUSES.length * (6 + 2 * 6 ** 2 + 3 * 6 ** 3),
})

function enumerateWords(length, prefix = [], output = []) {
  if (prefix.length === length) {
    output.push(prefix)
    return output
  }
  for (const operation of H4_OPERATIONS) {
    enumerateWords(length, [...prefix, operation], output)
  }
  return output
}

/**
 * Enumerate all operation words of lengths zero through three, grouped by the
 * four documented initial SL statuses. Ordering is stable: status order above,
 * then length, then H4_OPERATIONS order.
 */
export function generateH4Sequences() {
  const sequences = []
  for (const initialStatus of H4_INITIAL_STATUSES) {
    for (let length = 0; length <= H4_SEQUENCE_BUDGET.maxLength; length += 1) {
      for (const operations of enumerateWords(length)) {
        sequences.push(Object.freeze({
          index: sequences.length,
          initialStatus,
          operations: Object.freeze(operations),
        }))
      }
    }
  }
  return sequences
}

/** Build the complete SL PUT payload specified by the accepted plan. */
export function buildH4UpdatePayload(current, operation) {
  const payload = {
    title: current.title,
    description: current.description,
    severity: current.severity,
    status: current.status,
    testCaseId: current.testCaseId,
  }

  if (operation.kind === 'status') payload.status = operation.status
  else if (operation.kind === 'invalid-title') payload.title = operation.title
  else if (operation.kind === 'invalid-description') payload.description = operation.description
  else throw new TypeError(`Unknown H4 operation kind: ${operation.kind}`)

  return payload
}

/**
 * Predict semantics from the independent contract. `expectedEditable` can be
 * checked on accepted responses. Rejections require complete-record equality,
 * including timestamps. Successful `updatedAt` values are intentionally not
 * predicted because adapters use different clocks.
 */
export function expectedH4Outcome(current, operation) {
  const payload = buildH4UpdatePayload(current, operation)
  const accepted = operation.kind === 'status'
    && ALLOWED_NEXT[current.status]?.includes(operation.status) === true

  return Object.freeze({
    accepted,
    failureKind: accepted ? null : operation.kind === 'status' ? 'forbidden-transition' : 'validation',
    expectedEditable: accepted
      ? Object.freeze({
        title: payload.title,
        description: payload.description,
        severity: payload.severity,
        status: payload.status,
      })
      : Object.freeze({
        title: current.title,
        description: current.description,
        severity: current.severity,
        status: current.status,
      }),
    preserveEntireRecord: !accepted,
  })
}

const EDITABLE_FIELDS = Object.freeze(['title', 'description', 'severity', 'status'])
const IMMUTABLE_SL_FIELDS = Object.freeze([
  'id', 'testCaseId', 'sourceResultId', 'sourceRunId', 'createdAt',
])

/** Compare a successful adapter result without requiring identical clocks. */
export function assertAcceptedH4State(before, after, expectedEditable) {
  for (const field of EDITABLE_FIELDS) {
    assert.equal(after[field], expectedEditable[field], `accepted update changed ${field} incorrectly`)
  }
  for (const field of IMMUTABLE_SL_FIELDS) {
    assert.deepEqual(after[field], before[field], `accepted update changed immutable SL field ${field}`)
  }
}

/** Rejected operations must preserve the complete record, timestamps included. */
export function assertRejectedH4State(before, after) {
  assert.deepStrictEqual(after, before, 'rejected operation changed the stored SL record')
}
