import path from 'node:path'
import { createInterface } from 'node:readline'
import { fileURLToPath } from 'node:url'
import { registerArtifact } from './h5/artifacts.mjs'
import { startManaged } from './h5/managed.mjs'
import { createEnvironment } from './h5/ownership.mjs'
import { backupStore, createStore, inspectStore, restoreStore } from './h5/stores.mjs'

export { backupStore, createEnvironment, createStore, inspectStore, registerArtifact, restoreStore, startManaged }

const commands = {
  init: { args: 'NAME', run: ([name]) => createEnvironment(name) },
  'register-artifact': { args: 'ROOT NAME SHA', run: ([root, name, sha]) => registerArtifact({ root, name, sha }) },
  'create-store': { args: 'ROOT NAME', run: ([root, name]) => createStore({ root, name }) },
  'inspect-store': { args: 'ROOT STORE', run: ([root, store]) => inspectStore({ root, store }) },
  backup: { args: 'ROOT STORE NAME', run: ([root, store, name]) => backupStore({ root, store, name }) },
  restore: { args: 'ROOT BACKUP NAME', run: ([root, backup, name]) => restoreStore({ root, backup, name }) },
  run: { args: 'ROOT ARTIFACT STORE [PORT]', run: runUntilEnter },
}

async function runUntilEnter([root, artifact, store, port = '0']) {
  if (!/^\d+$/.test(port)) throw new Error('Port must be an integer from 0 to 65535')
  const instance = await startManaged({ root, artifact, store, port: Number(port) })
  console.log(JSON.stringify(instance.ready))
  console.error('Press Enter to stop and checkpoint the managed store.')
  const stdin = createInterface({ input: process.stdin })
  const stop = () => stdin.close()
  try {
    await new Promise((resolve) => {
      stdin.once('line', resolve)
      stdin.once('close', resolve)
      stdin.once('SIGINT', resolve)
      process.once('SIGINT', stop)
      process.once('SIGTERM', stop)
    })
  } finally {
    stdin.close()
    process.off('SIGINT', stop)
    process.off('SIGTERM', stop)
  }
  return instance.stop()
}

async function main([command, ...args]) {
  const entry = Object.hasOwn(commands, command) && commands[command]
  const usage = Object.entries(commands).map(([name, { args }]) => `  ${name} ${args}`).join('\n')
  if (command === '--help') {
    console.log(`Usage: node scripts/h5-recovery.mjs COMMAND\n${usage}`)
    return
  }
  const count = entry && entry.args.split(' ').length
  if (!entry || args.length > count || args.length < count - Number(command === 'run')) {
    throw new Error(`Usage: node scripts/h5-recovery.mjs COMMAND\n${usage}`)
  }
  console.log(JSON.stringify(await entry.run(args)))
}

const invokedDirectly = import.meta.main ??
  (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
if (invokedDirectly) {
  main(process.argv.slice(2)).catch((error) => {
    console.error(error.message)
    process.exitCode = 1
  })
}
