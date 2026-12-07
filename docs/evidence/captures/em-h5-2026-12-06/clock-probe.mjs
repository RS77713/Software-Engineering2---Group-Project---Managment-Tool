import assert from 'node:assert/strict'
import fs from 'node:fs'
import path from 'node:path'
import { fileURLToPath, pathToFileURL } from 'node:url'

const directory = path.dirname(fileURLToPath(import.meta.url))
const { root } = JSON.parse(fs.readFileSync(path.join(directory, 'managed-environment.json'), 'utf8').replace(/^\uFEFF/, ''))
const tool = path.join(root, 'artifacts/candidate/scripts/h5-recovery.mjs')
const { createStore, startManaged } = await import(pathToFileURL(tool))
const record = (event, data) => console.log(JSON.stringify({ event, ...data }))
const created = await createStore({ root, name: 'clock-probe' })
const instance = await startManaged({ root, artifact: 'candidate', store: created.store })
let outside = 0
try {
  record('probe-setup', { scope: 'Ten isolated same-status writes diagnose clock bounds; not a replay/pass of the failed release acceptance run', node: process.version, ready: instance.ready })
  for (let i = 1; i <= 10; i++) {
    const earliest = Date.now()
    const response = await fetch(instance.ready.url + '/api/bugs/1', { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: 'Synthetic linked defect', description: 'Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent', severity: 'Major', status: 'open', testCaseId: 10 }), signal: AbortSignal.timeout(5000) })
    const body = await response.json()
    const latest = Date.now()
    assert.equal(response.status, 200)
    assert.equal(body.data.sourceResultId, 50)
    const timestamp = Date.parse(body.data.updatedAt)
    const inBounds = timestamp >= earliest && timestamp <= latest
    if (!inBounds) outside++
    record('probe-sample', { i, earliest, latest, updatedAt: body.data.updatedAt, timestamp, inBounds, beforeEarliestMs: earliest - timestamp, afterLatestMs: timestamp - latest, httpDate: response.headers.get('date') })
  }
} finally {
  record('probe-stop', await instance.stop())
}
record('probe-summary', { samples: 10, outside, originalFailureStoreUntouched: true })
