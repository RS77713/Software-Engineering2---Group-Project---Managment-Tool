import assert from 'node:assert/strict'
import { test } from 'node:test'
import { completeBugUpdate, sourceLinkedBug, standaloneBug } from './fixtures/h4-v020-bugs.js'
import { createFakeBugAdapter, createSqliteBugAdapter } from './support/h4-bug-adapters.js'

function assertSaved(adapter, saved, expected) {
  assert.equal(new Date(saved.updatedAt).toISOString(), saved.updatedAt)
  assert.deepEqual(saved, { ...expected, updatedAt: saved.updatedAt })
  assert.deepEqual(adapter.read(), saved)
}

function assertRejected(adapter, body, status, original) {
  assert.throws(() => adapter.update(body), { status })
  assert.deepEqual(adapter.read(), original)
}

for (const [label, createAdapter] of [
  ['production SQLite', createSqliteBugAdapter],
  ['in-memory fake', createFakeBugAdapter],
]) {
  test(`${label}: reset and read reproduce every source-linked starting status`, (t) => {
    const adapter = createAdapter()
    t.after(() => adapter.close())
    for (const status of ['open', 'in-progress', 'resolved', 'closed']) {
      const expected = { ...sourceLinkedBug, status }
      assert.deepEqual(adapter.reset({ status }), expected)
      assert.deepEqual(adapter.read(), expected)
    }
    assert.deepEqual(adapter.reset(), sourceLinkedBug)
    const copy = adapter.read()
    copy.title = 'Mutated result copy'
    assert.deepEqual(adapter.read(), sourceLinkedBug)
  })

  test(`${label}: allowed and same-status writes preserve linked identity`, (t) => {
    const adapter = createAdapter()
    t.after(() => adapter.close())
    const original = adapter.reset()
    const edit = {
      title: 'Updated synthetic defect',
      description: 'Steps: Open the screen\nExpected: Visible form\nActual: Blank screen',
      severity: 'Critical',
      status: 'in-progress',
    }
    const saved = adapter.update(completeBugUpdate(original, edit))
    assertSaved(adapter, saved, { ...sourceLinkedBug, ...edit })

    const repeat = { title: 'Edited again at the same status' }
    assertSaved(adapter, adapter.update(completeBugUpdate(saved, repeat)), { ...sourceLinkedBug, ...edit, ...repeat })
  })

  test(`${label}: forbidden and invalid writes preserve the complete resource`, (t) => {
    const adapter = createAdapter()
    t.after(() => adapter.close())
    const original = adapter.reset()
    assertRejected(adapter, completeBugUpdate(original, { status: 'closed', title: 'Must not persist' }), 409, original)
    assertRejected(adapter, completeBugUpdate(original, { title: ' \n ', status: 'in-progress' }), 400, original)
    assertRejected(adapter, completeBugUpdate(original, { description: '🧪'.repeat(5001), status: 'in-progress' }), 400, original)
  })

  test(`${label}: source-linked writes require their existing case`, (t) => {
    const adapter = createAdapter()
    t.after(() => adapter.close())
    const original = adapter.reset()
    const omittedCase = completeBugUpdate(original, { title: 'Must not persist' })
    delete omittedCase.testCaseId
    assertRejected(adapter, omittedCase, 409, original)
    for (const testCaseId of [null, 20]) {
      assertRejected(adapter, completeBugUpdate(original, { title: 'Must not persist', testCaseId }), 409, original)
    }
    assertRejected(adapter, completeBugUpdate(original, { testCaseId: '10' }), 400, original)
  })

  test(`${label}: standalone case links can be replaced and cleared`, (t) => {
    const adapter = createAdapter()
    t.after(() => adapter.close())
    const original = adapter.reset({ kind: 'standalone' })
    assert.deepEqual(original, standaloneBug)
    const changed = adapter.update(completeBugUpdate(original, { testCaseId: 10 }))
    assertSaved(adapter, changed, { ...standaloneBug, testCaseId: 10 })
    const omittedCase = completeBugUpdate(changed)
    delete omittedCase.testCaseId
    assertSaved(adapter, adapter.update(omittedCase), { ...standaloneBug, testCaseId: null })

    adapter.reset({ kind: 'standalone' })
    assertSaved(adapter, adapter.update(completeBugUpdate(original, { testCaseId: null })), { ...standaloneBug, testCaseId: null })
  })
}
