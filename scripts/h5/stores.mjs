import { randomUUID } from 'node:crypto'
import fs from 'node:fs'
import path from 'node:path'
import Database from 'better-sqlite3'
import {
  checkedName, directoryId, inEnvironment, readOwnedFile, readRecord, reserveDirectory, sha256, writeRecord,
} from './ownership.mjs'

const fixture = new URL('../../server/test/fixtures/h4-v020-bugs.sql', import.meta.url)
const databaseName = 'synthetic.sqlite'
const tables = ['test_cases', 'suites', 'suite_test_cases', 'test_runs_v2', 'test_run_results', 'bugs', 'sqlite_sequence']
export const schemaSha256 = '1e60d356ffd5115d55d83de4158bfa63dfad80e0b5da70529d81227cada7a1f5'

function storeLocation(environment, store) {
  const [area, name, extra] = typeof store === 'string' ? store.split('/') : []
  if (!['stores', 'restores'].includes(area) || extra !== undefined) {
    throw new Error('Store must be stores/NAME or restores/NAME')
  }
  const directory = path.join(environment.root, area, checkedName(name))
  return {
    directory,
    databasePath: path.join(directory, databaseName),
    registration: path.join(environment.root, 'evidence', `store-${area}-${name}.json`),
  }
}

function readDatabase(databasePath) {
  for (const suffix of ['-wal', '-shm', '-journal']) {
    if (fs.lstatSync(databasePath + suffix, { throwIfNoEntry: false })) {
      throw new Error(`Store must be closed without SQLite companion files: ${databasePath + suffix}`)
    }
  }
  const image = readOwnedFile(databasePath)
  const { bytes } = image
  if (bytes.subarray(0, 16).toString('ascii') !== 'SQLite format 3\0' ||
      bytes[18] !== 1 || bytes[19] !== 1) {
    throw new Error('Expected a non-empty closed SQLite database in rollback journal mode')
  }
  return { ...image, digest: sha256(bytes) }
}

function readLogicalData(db, marker) {
  const schemaVersion = db.pragma('user_version', { simple: true })
  const schema = db.prepare('SELECT type, name, tbl_name, sql FROM sqlite_schema ORDER BY name').all()
  if (schemaVersion !== 1 || sha256(JSON.stringify(schema)) !== schemaSha256) {
    throw new Error('Incompatible store schema for the retained H4 and H5 artifacts')
  }
  const integrity = db.pragma('integrity_check')
  const foreignKeyViolations = db.pragma('foreign_key_check')
  if (integrity.length !== 1 || integrity[0].integrity_check !== 'ok' || foreignKeyViolations.length) {
    throw new Error('SQLite integrity or foreign key check failed')
  }
  const markerRow = db.prepare('SELECT title FROM bugs WHERE id = ?').get(marker.bugId)
  if (markerRow?.title !== marker.title) throw new Error('Synthetic store marker does not match')
  const rows = Object.fromEntries(tables.map((table) => [
    table, db.prepare(`SELECT * FROM ${table} ORDER BY rowid`).all(),
  ]))
  return { schemaVersion, schema, integrity, foreignKeyViolations, rows }
}

function inspectImage(image, marker) {
  // SQLite opens only this memory copy. Even a failed check cannot recover a
  // journal, create a sidecar, run a migration or seed rows on the input path.
  const db = new Database(image.bytes, { readonly: true })
  try {
    return readLogicalData(db, marker)
  } finally {
    db.close()
  }
}

function validMarker(marker) {
  return Number.isSafeInteger(marker?.bugId) && marker.bugId > 0 &&
    typeof marker.title === 'string' && /^H5 fixture [a-f0-9-]{36}$/.test(marker.title)
}

export function readStore(environment, store) {
  const location = storeLocation(environment, store)
  const record = readRecord(location.registration)
  if (record?.format !== 1 || record.environmentId !== environment.id || record.store !== store ||
      record.databasePath !== location.databasePath || typeof record.directoryId !== 'string' ||
      typeof record.fileId !== 'string' || !validMarker(record.marker)) {
    throw new Error('Invalid registered store identity')
  }
  directoryId(location.directory, record.directoryId)
  const image = readDatabase(location.databasePath)
  if (image.fileId !== record.fileId || image.digest !== record.digest) {
    throw new Error('Store file differs from its last registered closed state')
  }
  const logical = inspectImage(image, record.marker)
  return { ...location, record, image, logical }
}

function registerStore(environment, store, location, id, marker, image) {
  const record = {
    format: 1, environmentId: environment.id, store, databasePath: location.databasePath,
    directoryId: id, fileId: image.fileId, digest: image.digest, marker,
  }
  directoryId(location.directory, id)
  writeRecord(location.registration, record)
  return record
}

export function createStore({ root, name }) {
  return inEnvironment(root, (environment) => {
    const store = `stores/${checkedName(name)}`
    const location = storeLocation(environment, store)
    if (fs.lstatSync(location.registration, { throwIfNoEntry: false })) {
      throw new Error('This store name already has a registration')
    }
    const id = reserveDirectory(location.directory)
    const db = new Database(':memory:')
    const marker = { title: `H5 fixture ${randomUUID()}` }
    try {
      db.exec(fs.readFileSync(fixture, 'utf8').replaceAll('\r\n', '\n'))
      const { lastInsertRowid } = db.prepare(`
        INSERT INTO bugs (title, description, severity, created_at, updated_at)
        VALUES (?, 'Synthetic retained store marker', 'Minor', '2026-12-05T00:00:00.000Z', '2026-12-05T00:00:00.000Z')
      `).run(marker.title)
      marker.bugId = lastInsertRowid
      readLogicalData(db, marker)
      directoryId(location.directory, id)
      fs.writeFileSync(location.databasePath, db.serialize(), { flag: 'wx', mode: 0o600 })
    } finally {
      db.close()
    }
    const image = readDatabase(location.databasePath)
    return registerStore(environment, store, location, id, marker, image)
  })
}

export function inspectStore({ root, store }) {
  return inEnvironment(root, (environment) => {
    const { record, logical } = readStore(environment, store)
    return { ...record, logical }
  })
}

export function recordClosedStore(environment, store, expected) {
  const location = storeLocation(environment, store)
  const current = readRecord(location.registration)
  if (JSON.stringify(current) !== JSON.stringify(expected)) {
    throw new Error('Store registration changed during managed startup')
  }
  directoryId(location.directory, expected.directoryId)
  const image = readDatabase(location.databasePath)
  if (image.fileId !== expected.fileId) throw new Error('Store file was replaced while running')
  inspectImage(image, expected.marker)
  const record = { ...expected, digest: image.digest }
  const pending = `${location.registration}.${randomUUID()}.pending`
  writeRecord(pending, record)
  fs.renameSync(pending, location.registration)
  return record
}

export function backupStore({ root, store, name }) {
  return inEnvironment(root, (environment) => {
    const source = readStore(environment, store)
    const directory = path.join(root, 'backups', checkedName(name))
    const id = reserveDirectory(directory)
    const snapshotPath = path.join(directory, databaseName)
    // The verified capture is the complete, closed SQLite image (DELETE header,
    // no companions). It is the same image used to calculate the logical manifest.
    directoryId(directory, id)
    fs.writeFileSync(snapshotPath, source.image.bytes, { flag: 'wx', mode: 0o600 })
    const snapshot = readDatabase(snapshotPath)
    if (snapshot.digest !== source.record.digest) throw new Error('Backup image verification failed')
    const manifest = {
      format: 1, environmentId: environment.id, backup: name, directoryId: id,
      source: source.record, sha256: snapshot.digest, logical: source.logical,
    }
    const manifestPath = path.join(directory, 'manifest.json')
    directoryId(directory, id)
    writeRecord(manifestPath, manifest)
    return { backup: name, snapshotPath, manifestPath, sha256: manifest.sha256 }
  })
}

export function restoreStore({ root, backup, name }) {
  return inEnvironment(root, (environment) => {
    const store = `restores/${checkedName(name)}`
    const location = storeLocation(environment, store)
    const directory = path.join(root, 'backups', checkedName(backup))
    const id = directoryId(directory)
    const manifest = readRecord(path.join(directory, 'manifest.json'))
    if (manifest?.format !== 1 || manifest.environmentId !== environment.id ||
        manifest.backup !== backup || manifest.directoryId !== id ||
        manifest.source?.environmentId !== environment.id || !validMarker(manifest.source.marker) ||
        !/^[a-f0-9]{64}$/.test(manifest.sha256) || manifest.source.digest !== manifest.sha256) {
      throw new Error('Invalid backup manifest identity')
    }
    const snapshot = readDatabase(path.join(directory, databaseName))
    if (snapshot.digest !== manifest.sha256) throw new Error('Backup digest does not match')
    const logical = inspectImage(snapshot, manifest.source.marker)
    if (JSON.stringify(logical) !== JSON.stringify(manifest.logical)) {
      throw new Error('Backup does not match the pre-recorded logical manifest')
    }
    if (fs.lstatSync(location.registration, { throwIfNoEntry: false })) {
      throw new Error('This restored store name already has a registration')
    }
    const restoredId = reserveDirectory(location.directory)
    directoryId(location.directory, restoredId)
    fs.writeFileSync(location.databasePath, snapshot.bytes, { flag: 'wx', mode: 0o600 })
    const image = readDatabase(location.databasePath)
    if (image.digest !== snapshot.digest) throw new Error('Restored image verification failed')
    return registerStore(environment, store, location, restoredId, manifest.source.marker, image)
  })
}
