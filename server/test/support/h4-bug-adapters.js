import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import Database from 'better-sqlite3'
import { getBug, updateBug } from '../../bugs.js'
import { sourceLinkedBug, standaloneBug } from '../fixtures/h4-v020-bugs.js'

const fixtureSql = readFileSync(new URL('../fixtures/h4-v020-bugs.sql', import.meta.url), 'utf8')
const transitions = {
  open: ['in-progress'],
  'in-progress': ['open', 'resolved'],
  resolved: ['in-progress', 'closed'],
  closed: ['open'],
}
const severities = ['Critical', 'Major', 'Minor', 'Trivial']
const fields = ['title', 'description', 'severity', 'status', 'testCaseId']

export function openH4Fixture(filename = ':memory:') {
  const db = new Database(filename)
  try {
    db.exec(fixtureSql)
    db.pragma('foreign_keys = ON')
    return db
  } catch (error) {
    db.close()
    throw error
  }
}

function initialBug({ status = 'open', kind = 'source-linked' } = {}) {
  assert.ok(Object.keys(transitions).includes(status), 'Fixture status must be known')
  assert.ok(['source-linked', 'standalone'].includes(kind), 'Fixture kind must be known')
  return { ...(kind === 'source-linked' ? sourceLinkedBug : standaloneBug), status }
}

// Both adapters require reset before read/update and return independent copies of the Bug.
export function createSqliteBugAdapter() {
  let db
  let id
  function close() {
    if (db?.open) db.close()
    db = undefined
  }
  return {
    reset(options) {
      const initial = initialBug(options)
      close()
      db = openH4Fixture()
      id = initial.id
      db.prepare('UPDATE bugs SET status = ? WHERE id = ?').run(initial.status, id)
      return getBug(db, id)
    },
    read() { return getBug(db, id) },
    update(payload) { return updateBug(db, id, payload) },
    close,
  }
}

function reject(status, message) {
  throw Object.assign(new Error(message), { status })
}

function requiredText(value, limit, field) {
  if (typeof value !== 'string') reject(400, `${field} must be a string`)
  const text = value.trim()
  if (!text || [...text].length > limit) reject(400, `${field} is outside its allowed length`)
  return text
}

// This fake implements only the tested Bug update contract on the two synthetic cases.
export function createFakeBugAdapter() {
  let bug
  return {
    reset(options) {
      bug = initialBug(options)
      return { ...bug }
    },
    read() { return { ...bug } },
    update(payload) {
      if (!payload || typeof payload !== 'object' || Array.isArray(payload) ||
          Object.keys(payload).some((field) => !fields.includes(field))) {
        reject(400, 'Expected editable Bug fields')
      }
      const title = requiredText(payload.title, 200, 'title')
      const description = requiredText(payload.description, 5000, 'description')
      const { severity, status, testCaseId = null } = payload
      if (!severities.includes(severity) || !Object.keys(transitions).includes(status) ||
          (testCaseId !== null && (!Number.isSafeInteger(testCaseId) || testCaseId < 1))) {
        reject(400, 'Invalid severity, status or case')
      }

      if (bug.sourceResultId !== null && testCaseId !== bug.testCaseId) {
        reject(409, 'Source-linked case cannot change')
      }
      if (bug.sourceResultId === null && ![null, 10, 20].includes(testCaseId)) {
        reject(404, 'Unknown synthetic case')
      }
      if (status !== bug.status && !transitions[bug.status].includes(status)) {
        reject(409, 'Forbidden lifecycle transition')
      }

      bug = { ...bug, title, description, severity, status, testCaseId, updatedAt: new Date().toISOString() }
      return { ...bug }
    },
    close() { bug = undefined },
  }
}
