import assert from 'node:assert/strict'
import fs from 'node:fs'
import { sourceLinkedBug } from '../../../../server/test/fixtures/h4-v020-bugs.js'

const [healthPath, releasePath, releaseHeadersPath, bugPath, oldBugPath] = process.argv.slice(2)
const read = (file) => fs.readFileSync(file, 'utf8')
const health = JSON.parse(read(healthPath))
const release = JSON.parse(read(releasePath))
const releaseHeaders = read(releaseHeadersPath).toLowerCase()
const bug = JSON.parse(read(bugPath))
const oldBugText = read(oldBugPath)

assert.deepEqual(health, { success: true, data: { status: 'ok' }, error: null })
assert.deepEqual(release, {
  success: true,
  data: { commitSha: '17bf937dbbed3725198096d015626b77cbebf31c' },
  error: null,
})
assert.match(releaseHeaders, /^cache-control:\s*no-store\s*$/m)
assert.deepEqual(bug, { success: true, data: sourceLinkedBug, error: null })
assert.equal(read(bugPath), oldBugText)
console.log('PASS: health is ok; no-store release SHA is the intended v1.0.1 commit; complete Bug #1 response is identical to old v1.0.0 response and literal fixture')
