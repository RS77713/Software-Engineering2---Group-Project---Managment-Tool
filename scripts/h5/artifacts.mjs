import { execFileSync } from 'node:child_process'
import fs from 'node:fs'
import { createRequire } from 'node:module'
import path from 'node:path'
import { checkedName, directoryId, inEnvironment, readOwnedFile, readRecord, sha256, writeRecord } from './ownership.mjs'
import { schemaSha256 } from './stores.mjs'

// H4's checked schema initializer and migration at c582623190951bcbbbd5bfab766d6aea89a2f672.
// Accept the H5 artifact only while it uses the same schema code.
const schemaSources = {
  'server/db.js': '01c514b73644cab080e17d84535730f5b7ae66e4d5a8dd2be9785fba84832951',
  'server/migrations.js': 'c924c9d3bddbd14aaa464444bce907792053c23405068bd1e557cd973e062581',
  'server/migrations/001-bugs.sql': 'f2f0355ce0be8d8d2c6431c962f3030832b3e8055e0fdd2e3bce8146a55b0b25',
}
const configFiles = ['.npmrc', 'package.json', 'client/package.json', 'server/package.json', 'client/vite.config.js']

function artifactRecordPath(root, name) {
  return path.join(root, 'evidence', `artifact-${checkedName(name)}.json`)
}

function git(directory, ...args) {
  return execFileSync('git', ['-C', directory, ...args], { encoding: 'utf8' }).trim()
}

function fileHashes(directory, relativeDirectory = '') {
  const contents = path.join(directory, relativeDirectory)
  directoryId(contents)
  return fs.readdirSync(contents).sort()
    .flatMap((name) => {
      const relative = relativeDirectory ? `${relativeDirectory}/${name}` : name
      return fs.lstatSync(path.join(directory, relative)).isDirectory() ? fileHashes(directory, relative)
        : [[relative, sha256(readOwnedFile(path.join(directory, relative)).bytes)]]
    })
}

function collectArtifact(environment, name, sha) {
  if (typeof sha !== 'string' || !/^[a-f0-9]{40}$/.test(sha)) {
    throw new Error('Artifact requires its full Git commit SHA')
  }
  const directory = path.join(environment.root, 'artifacts', checkedName(name))
  const id = directoryId(directory)
  const top = fs.realpathSync(git(directory, 'rev-parse', '--show-toplevel'))
  const sourceSha = git(directory, 'rev-parse', 'HEAD')
  if (top !== directory || sourceSha !== sha || git(directory, 'status', '--porcelain', '--untracked-files=all')) {
    throw new Error('Artifact must be a clean checkout at the requested exact SHA')
  }
  for (const [file, digest] of Object.entries(schemaSources)) {
    const text = readOwnedFile(path.join(directory, file)).bytes.toString('utf8').replaceAll('\r\n', '\n')
    if (sha256(text) !== digest) throw new Error(`Artifact has incompatible schema code: ${file}`)
  }
  const app = path.join(directory, 'server', 'app.js')
  const requireFromArtifact = createRequire(app)
  for (const dependency of ['express', 'better-sqlite3']) {
    const resolved = fs.realpathSync(requireFromArtifact.resolve(dependency))
    const relative = path.relative(directory, resolved)
    if (!/^(server[\\/])?node_modules[\\/]/.test(relative)) {
      throw new Error(`Install ${dependency} in the selected artifact checkout`)
    }
  }
  const dist = path.join(directory, 'client', 'dist')
  const files = Object.fromEntries(fileHashes(dist))
  const html = readOwnedFile(path.join(dist, 'index.html')).bytes.toString('utf8')
  const entry = html.match(/<script\b[^>]*\bsrc="\/(assets\/[a-zA-Z0-9_-]+\.js)"/)?.[1]
  if (!entry || !Object.hasOwn(files, entry)) throw new Error('Artifact needs a built Vite entry script')
  directoryId(directory, id)
  return {
    format: 1, environmentId: environment.id, name, directory, directoryId: id, sourceSha,
    appSha256: sha256(readOwnedFile(app).bytes),
    schemaSha256,
    lockSha256: sha256(readOwnedFile(path.join(directory, 'package-lock.json')).bytes),
    configSha256: sha256(JSON.stringify(configFiles.map((file) => [
      file, sha256(readOwnedFile(path.join(directory, file)).bytes),
    ]))),
    buildSha256: sha256(JSON.stringify(files)),
    servedFiles: { '/': files['index.html'], [`/${entry}`]: files[entry] },
  }
}

export function registerArtifact({ root, name, sha }) {
  return inEnvironment(root, (environment) => {
    const artifact = collectArtifact(environment, name, sha)
    writeRecord(artifactRecordPath(root, name), artifact)
    return artifact
  })
}

export function readArtifact(environment, name) {
  const expected = readRecord(artifactRecordPath(environment.root, name))
  if (expected?.format !== 1 || expected.environmentId !== environment.id || expected.name !== name) {
    throw new Error('Invalid artifact registration')
  }
  const actual = collectArtifact(environment, name, expected.sourceSha)
  if (JSON.stringify(actual) !== JSON.stringify(expected)) {
    throw new Error('Artifact differs from its registered source, configuration or build')
  }
  return actual
}
