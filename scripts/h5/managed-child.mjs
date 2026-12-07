import { once } from 'node:events'
import { realpathSync } from 'node:fs'
import { createServer } from 'node:http'
import path from 'node:path'
import { pathToFileURL } from 'node:url'
import { readArtifact } from './artifacts.mjs'
import { directoryId, ownedEnvironment } from './ownership.mjs'
import { readStore, recordClosedStore } from './stores.mjs'

const request = JSON.parse(process.argv[2])
let environment
let preflight
let app
let db
let stopping
const server = createServer((req, res) => {
  if (app) app(req, res)
  else res.writeHead(503).end()
})

function reply(message) {
  if (!process.connected) return Promise.resolve()
  return new Promise((resolve, reject) => {
    process.send(message, (error) => error ? reject(error) : resolve())
  })
}

async function start() {
  if (!process.connected) throw new Error('Managed child requires its parent IPC channel')
  environment = ownedEnvironment(request.root)
  directoryId(path.join(request.root, '.h5-active'), request.lockId)
  const artifact = readArtifact(environment, request.artifact.name)
  if (JSON.stringify(artifact) !== JSON.stringify(request.artifact)) {
    throw new Error('Artifact changed at startup handoff')
  }
  server.listen(request.port, '127.0.0.1')
  await once(server, 'listening')

  preflight = readStore(environment, request.store.store)
  if (JSON.stringify(preflight.record) !== JSON.stringify(request.store)) {
    throw new Error('Store identity or schema changed at startup handoff')
  }
  if (!process.connected) throw new Error('Managed parent disconnected before startup')
  process.env.DB_PATH = preflight.databasePath
  const appUrl = pathToFileURL(path.join(artifact.directory, 'server', 'app.js'))
  db = (await import(new URL('./db.js', appUrl).href)).db
  const database = db.pragma('database_list').find(({ name }) => name === 'main')
  const schemaVersion = db.pragma('user_version', { simple: true })
  const databasePath = realpathSync(database.file)
  const address = server.address()
  if (databasePath !== preflight.databasePath || schemaVersion !== preflight.logical.schemaVersion ||
      address.address !== '127.0.0.1' || (request.port !== 0 && address.port !== request.port)) {
    throw new Error('Actual listener or database does not match the preflight')
  }
  const artifactApp = (await import(appUrl.href)).default
  artifactApp.locals.verifiedCommitSha = artifact.sourceSha
  app = artifactApp
  await reply({ event: 'ready', pid: process.pid, address, databasePath, schemaVersion })
}

async function shutdown() {
  if (server.listening) {
    await new Promise((resolve, reject) => {
      server.close((error) => error ? reject(error) : resolve())
    })
  }
  if (!db) return
  try {
    const [checkpoint] = db.pragma('wal_checkpoint(TRUNCATE)')
    if (checkpoint.busy !== 0 || db.pragma('journal_mode = DELETE', { simple: true }) !== 'delete') {
      throw new Error('Could not quiesce the managed database')
    }
  } finally {
    db.close()
  }
  const store = recordClosedStore(environment, request.store.store, preflight.record)
  await reply({ event: 'stopped', pid: process.pid, databasePath: store.databasePath, digest: store.digest })
}

const started = start()
function stop(startError) {
  stopping ??= (async () => {
    try {
      await started.catch(() => {})
      await shutdown()
      if (startError) throw startError
    } catch (error) {
      process.exitCode = 1
      await reply({ event: 'error', message: error.message }).catch(() => {})
    } finally {
      if (process.connected) process.disconnect()
    }
  })()
}
started.catch(stop)
process.on('message', (message) => { if (message === 'stop') stop() })
process.on('disconnect', () => stop())
for (const signal of ['SIGINT', 'SIGTERM']) process.on(signal, () => stop())
