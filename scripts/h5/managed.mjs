import { fork } from 'node:child_process'
import { setTimeout as delay } from 'node:timers/promises'
import { readArtifact } from './artifacts.mjs'
import { lockEnvironment, sha256 } from './ownership.mjs'
import { readStore } from './stores.mjs'

const childScript = new URL('./managed-child.mjs', import.meta.url)
const ignoredEnvironment = new Set(['DB_PATH', 'TEST_DB_PATH', 'HOST', 'PORT', 'NODE_OPTIONS', 'NODE_PATH'])

async function waitFor(promise, message) {
  const timer = new AbortController()
  try {
    return await Promise.race([
      promise,
      delay(20000, undefined, { signal: timer.signal, ref: false }).then(() => { throw new Error(message) }),
    ])
  } finally {
    timer.abort()
  }
}

async function servedHashes(url, expected) {
  const actual = {}
  for (const [route, digest] of Object.entries(expected)) {
    const response = await fetch(url + route, { redirect: 'error', signal: AbortSignal.timeout(5000) })
    const content = Buffer.from(await response.arrayBuffer())
    actual[route] = sha256(content)
    if (!response.ok || actual[route] !== digest) throw new Error(`Served build mismatch: ${route}`)
  }
  return actual
}

export async function startManaged({ root, artifact: artifactName, store: storeName, port = 0 }) {
  if (!Number.isInteger(port) || port < 0 || port > 65535) throw new Error('Port must be an integer from 0 to 65535')
  const lease = lockEnvironment(root)
  let child
  let exited
  let stopped
  let failure
  try {
    const { record: store } = readStore(lease.environment, storeName)
    const artifact = readArtifact(lease.environment, artifactName)
    const env = Object.fromEntries(Object.entries(process.env)
      .filter(([name]) => !ignoredEnvironment.has(name.toUpperCase())))
    child = fork(childScript, [JSON.stringify({ root, lockId: lease.lockId, artifact, store, port })], {
      cwd: artifact.directory, env, execArgv: [], stdio: ['ignore', 'ignore', 'inherit', 'ipc'],
    })
    exited = new Promise((resolve, reject) => {
      child.once('close', (code, signal) => {
        try {
          lease.release()
          resolve({ code, signal })
        } catch (error) {
          reject(error)
        }
      })
    })
    // The child can exit before a caller requests stop.
    exited.catch(() => {})
    const started = new Promise((resolve, reject) => {
      child.on('message', (message) => {
        if (message.event === 'ready') resolve(message)
        if (message.event === 'stopped') stopped = message
        if (message.event === 'error') {
          failure = new Error(message.message)
          reject(failure)
        }
      })
      child.on('error', (error) => {
        failure = error
        reject(error)
      })
      exited.then(({ code, signal }) => {
        reject(failure ?? new Error(`Managed child exited during startup (${signal ?? code})`))
      }, reject)
    })
    const listener = await waitFor(started, 'Managed startup timed out')
    if (listener.pid !== child.pid || listener.address.address !== '127.0.0.1' ||
        listener.databasePath !== store.databasePath) {
      throw new Error('Managed child reported an unexpected listener or database')
    }
    const url = `http://127.0.0.1:${listener.address.port}`
    const served = await servedHashes(url, artifact.servedFiles)
    let shutdown
    return {
      ready: { ...listener, url, artifact, store, served },
      stop() {
        shutdown ??= (async () => {
          if (child.connected && !stopped) child.send('stop', () => {})
          const result = await waitFor(exited, 'Managed shutdown timed out. The environment stays locked while active.')
          if (result.code !== 0 || !stopped) {
            throw failure ?? new Error(`Managed child did not acknowledge a clean stop (${result.signal ?? result.code})`)
          }
          return { ...stopped, exitCode: result.code }
        })()
        return shutdown
      },
    }
  } catch (error) {
    if (child && exited) {
      if (child.connected) child.send('stop', () => {})
      await waitFor(exited, 'Managed startup failed and the child has not closed')
    } else {
      lease.release()
    }
    throw error
  }
}
