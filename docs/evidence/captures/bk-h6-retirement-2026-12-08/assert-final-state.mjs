import assert from 'node:assert/strict'
import crypto from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import { execFileSync } from 'node:child_process'

const [beforePath, afterPath, backupReceiptPath, h5RegistrationPath, h6RegistrationPath] = process.argv.slice(2)
const read = (file) => JSON.parse(fs.readFileSync(file, 'utf8'))
const sha = (bytes) => crypto.createHash('sha256').update(bytes).digest('hex')
const before = read(beforePath)
const after = read(afterPath)
const backup = read(backupReceiptPath)
const backupManifest = read(backup.manifestPath)

assert.deepEqual(after.logical, before.logical)
assert.equal(after.logical.schemaVersion, 1)
assert.equal(after.logical.rows.sqlite_sequence.find((row) => row.name === 'bugs')?.seq, 5)
assert.deepEqual(after.logical.integrity, [{ integrity_check: 'ok' }])
assert.deepEqual(after.logical.foreignKeyViolations, [])
assert.equal(after.logical.rows.bugs[0].title, 'Synthetic linked defect')
assert.equal(after.logical.rows.bugs[0].source_result_id, 50)

const actualBackupSha = sha(fs.readFileSync(backup.snapshotPath))
assert.equal(actualBackupSha, backup.sha256)
assert.equal(actualBackupSha, backupManifest.sha256)
assert.equal(actualBackupSha, before.digest)
assert.deepEqual(backupManifest.logical, before.logical)

function treeFiles(directory, relative = '') {
  return fs.readdirSync(path.join(directory, relative)).sort().flatMap((name) => {
    const child = relative ? `${relative}/${name}` : name
    const fullPath = path.join(directory, child)
    return fs.lstatSync(fullPath).isDirectory()
      ? treeFiles(directory, child)
      : [[child, sha(fs.readFileSync(fullPath))]]
  })
}
for (const [file, expectedSha] of [
  [h5RegistrationPath, '4b412b36b35e28e7d37cd309573d8341ae3a9874'],
  [h6RegistrationPath, '17bf937dbbed3725198096d015626b77cbebf31c'],
]) {
  const artifact = read(file)
  assert.equal(artifact.sourceSha, expectedSha)
  const actualSourceSha = execFileSync('git', ['-C', artifact.directory, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
  assert.equal(actualSourceSha, expectedSha)
  const dist = path.join(artifact.directory, 'client', 'dist')
  const servedFiles = Object.fromEntries(treeFiles(dist))
  assert.equal(sha(JSON.stringify(servedFiles)), artifact.buildSha256)
  for (const [url, expectedAssetSha] of Object.entries(artifact.servedFiles)) {
    const relative = url === '/' ? 'index.html' : url.slice(1)
    assert.equal(servedFiles[relative], expectedAssetSha)
  }
  console.log(`PASS: registered source ${expectedSha} and built files remain reachable and match fingerprints at ${artifact.directory}`)
}
console.log(`PASS: full closed logical store matches baseline; backup image and manifest remain unchanged at SHA-256 ${actualBackupSha}`)
