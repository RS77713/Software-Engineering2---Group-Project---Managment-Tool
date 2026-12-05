import { createHash, randomUUID } from 'node:crypto'
import fs from 'node:fs'
import { tmpdir } from 'node:os'
import path from 'node:path'

const areas = ['artifacts', 'stores', 'backups', 'restores', 'evidence']
const prefix = 'qa-h5-'
const marker = '.h5-environment.json'

export function checkedName(name) {
  if (typeof name !== 'string' || !/^[a-z0-9][a-z0-9-]{0,47}$/.test(name) ||
      /^(con|prn|aux|nul|com[0-9]|lpt[0-9])$/.test(name)) {
    throw new Error('Use an owned name of 1–48 lowercase letters, digits or hyphens')
  }
  return name
}

export function sha256(bytes) {
  return createHash('sha256').update(bytes).digest('hex')
}

function identity(stat) {
  return `${stat.dev}:${stat.ino}`
}

export function directoryId(directory, expected) {
  const stat = fs.lstatSync(directory, { bigint: true, throwIfNoEntry: false })
  if (!stat?.isDirectory() || fs.realpathSync(directory) !== directory ||
      (expected !== undefined && expected !== identity(stat))) {
    throw new Error(`Missing, linked or replaced directory: ${directory}`)
  }
  return identity(stat)
}

export function reserveDirectory(directory) {
  directoryId(path.dirname(directory))
  // mkdir without recursive mode reserves the entire destination file set.
  fs.mkdirSync(directory, { mode: 0o700 })
  return directoryId(directory)
}

export function readOwnedFile(file) {
  const stat = fs.lstatSync(file, { bigint: true, throwIfNoEntry: false })
  if (!stat?.isFile() || stat.nlink !== 1n || fs.realpathSync(file) !== file) {
    throw new Error(`Missing or linked file: ${file}`)
  }
  const fd = fs.openSync(file, 'r')
  try {
    if (identity(fs.fstatSync(fd, { bigint: true })) !== identity(stat)) {
      throw new Error(`File was replaced while opening: ${file}`)
    }
    return { bytes: fs.readFileSync(fd), fileId: identity(stat) }
  } finally {
    fs.closeSync(fd)
  }
}

export function readRecord(file) {
  return JSON.parse(readOwnedFile(file).bytes.toString('utf8'))
}

export function writeRecord(file, record) {
  directoryId(path.dirname(file))
  fs.writeFileSync(file, JSON.stringify(record, null, 2) + '\n', { flag: 'wx', mode: 0o600 })
}

export function createEnvironment(name) {
  const root = fs.mkdtempSync(path.join(fs.realpathSync(tmpdir()), `${prefix}${checkedName(name)}-`))
  const id = randomUUID()
  const directories = Object.fromEntries(areas.map((area) => [
    area, reserveDirectory(path.join(root, area)),
  ]))
  writeRecord(path.join(root, marker), { format: 1, id, root, rootId: directoryId(root), directories })
  return { root, id }
}

export function ownedEnvironment(root) {
  if (typeof root !== 'string' || path.dirname(root) !== fs.realpathSync(tmpdir()) ||
      path.resolve(root) !== root || !/^qa-h5-[a-z0-9-]+-[a-z0-9]{6}$/i.test(path.basename(root))) {
    throw new Error('Expected the absolute path of a named H5 temporary environment')
  }
  const rootId = directoryId(root)
  const record = readRecord(path.join(root, marker))
  if (record?.format !== 1 || record.root !== root || record.rootId !== rootId ||
      typeof record.id !== 'string' || !record.directories) {
    throw new Error('Invalid H5 environment ownership marker')
  }
  for (const area of areas) {
    if (typeof record.directories[area] !== 'string') throw new Error('Missing H5 area ownership')
    directoryId(path.join(root, area), record.directories[area])
  }
  return record
}

export function lockEnvironment(root) {
  const environment = ownedEnvironment(root)
  const lock = path.join(root, '.h5-active')
  let lockId
  try {
    lockId = reserveDirectory(lock)
  } catch (error) {
    if (error.code === 'EEXIST') throw new Error('H5 environment is already in use', { cause: error })
    throw error
  }
  return {
    environment,
    lockId,
    release() {
      directoryId(lock, lockId)
      fs.rmdirSync(lock)
    },
  }
}

export async function inEnvironment(root, action) {
  const lease = lockEnvironment(root)
  try {
    return await action(lease.environment)
  } finally {
    lease.release()
  }
}
