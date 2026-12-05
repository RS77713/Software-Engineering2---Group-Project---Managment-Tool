import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import { existsSync, mkdtempSync, rmSync } from 'node:fs'
import { devNull, tmpdir } from 'node:os'
import { join, resolve } from 'node:path'
import { pathToFileURL } from 'node:url'
import { releaseBugs, releaseCommit } from './h4-v020-bugs.js'

// Generate the inspectable SQL fixture from a clean, installed v0.2.0 checkout.
assert.equal(process.argv.length, 3, 'Supply the installed v0.2.0 checkout directory')
const releaseDirectory = resolve(process.argv[2])
const checkout = execFileSync('git', ['-C', releaseDirectory, 'rev-parse', 'HEAD'], { encoding: 'utf8' }).trim()
assert.equal(checkout, releaseCommit)
execFileSync('git', ['-C', releaseDirectory, 'diff', '--quiet', 'HEAD', '--'])

const directory = mkdtempSync(join(tmpdir(), 'qa-h4-release-fixture-'))
const filename = join(directory, 'release.sqlite')
process.env.TEST_DB_PATH = filename
let db
try {
  db = (await import(pathToFileURL(join(releaseDirectory, 'server/db.js')))).db
  const { createBug, getBug } = await import(pathToFileURL(join(releaseDirectory, 'server/bugs.js')))
  assert.equal(db.pragma('user_version', { simple: true }), 1)
  const { version: sqlite } = db.prepare('SELECT sqlite_version() AS version').get()

  db.transaction(() => {
    db.exec(`
      INSERT INTO test_cases (id, title, steps, expected_result, severity, status, created_at, updated_at)
      VALUES (10, 'Synthetic source case [Core]', '["open"]', 'Visible form', 'Major', 'ready', '2020-01-01', '2020-01-01'),
             (20, 'Synthetic alternate case [Core]', '["inspect"]', 'Visible result', 'Minor', 'ready', '2020-01-01', '2020-01-01');
      INSERT INTO suites (id, name, feature, status, created_at, updated_at)
      VALUES (30, 'Synthetic suite', 'Core', 'ready', '2020-01-01', '2020-01-01');
      INSERT INTO suite_test_cases VALUES (30, 10, 0), (30, 20, 1);
      INSERT INTO test_runs_v2 (id, suite_id, status, fail_count, start_time, created_by)
      VALUES (40, 30, 'failed', 1, '2020-01-01', 'synthetic tester');
      INSERT INTO test_run_results (id, run_id, test_case_id, result)
      VALUES (50, 40, 10, 'failed');
    `)
    for (const original of releaseBugs) {
      const { title, description, severity, testCaseId, sourceResultId } = original
      const added = createBug(db, { title, description, severity, testCaseId, sourceResultId })
      assert.equal(added.id, original.id)
      // Use fixed synthetic timestamps so regenerating the fixture is reproducible.
      db.prepare('UPDATE bugs SET created_at = ?, updated_at = ? WHERE id = ?')
        .run(original.createdAt, original.updatedAt, added.id)
      assert.deepEqual(getBug(db, added.id), original)
    }
  })()
  assert.deepEqual(db.pragma('foreign_key_check'), [])
  db.close()
  const dump = execFileSync('sqlite3', ['-batch', '-init', devNull, filename, '.dump'], { encoding: 'utf8' })
  process.stdout.write(`-- Synthetic Bug fixture from v0.2.0 (${releaseCommit})\n${dump.trimEnd()}\nPRAGMA user_version = 1;\n`)
  console.error(JSON.stringify({ releaseCommit, sqlite, userVersion: 1, bugIds: releaseBugs.map((bug) => bug.id) }))
} finally {
  if (db?.open) db.close()
  rmSync(directory, { recursive: true, force: true })
  assert.ok(!existsSync(directory))
  console.error('Removed the generator-owned temporary SQLite directory.')
}
