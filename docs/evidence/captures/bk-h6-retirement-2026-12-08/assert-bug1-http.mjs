import assert from 'node:assert/strict'
import fs from 'node:fs'
import { sourceLinkedBug } from '../../../../server/test/fixtures/h4-v020-bugs.js'

const responsePath = process.argv[2]
const response = JSON.parse(fs.readFileSync(responsePath, 'utf8'))
assert.deepEqual(response, { success: true, data: sourceLinkedBug, error: null })
console.log(`PASS: HTTP Bug #1 exactly matches the literal fixture, including case ${response.data.testCaseId}, result ${response.data.sourceResultId}, run ${response.data.sourceRunId}`)
