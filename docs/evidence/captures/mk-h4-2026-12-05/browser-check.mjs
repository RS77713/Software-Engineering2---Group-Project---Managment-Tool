// Real old-release HTTP/SQLite fixtures and installed Chrome; no browser dependency.
import assert from 'node:assert/strict'
import fs from 'node:fs'
import os from 'node:os'
import path from 'node:path'
import { spawn, execFileSync } from 'node:child_process'
import { fileURLToPath } from 'node:url'
import Database from 'better-sqlite3'
const out = path.dirname(fileURLToPath(import.meta.url))
const root = execFileSync('git', ['rev-parse', '--show-toplevel'], { encoding: 'utf8' }).trim()
const temp = fs.mkdtempSync(path.join(os.tmpdir(), 'mk-h4-browser-'))
const database = path.join(temp, 'fixture.sqlite')
const old = path.join(temp, 'old-release')
fs.mkdirSync(old)
execFileSync('tar', ['-x', '-C', old], { input: execFileSync('git', ['archive', 'v0.2.0', 'server', 'package.json']) })
fs.symlinkSync(path.join(root, 'node_modules'), path.join(old, 'node_modules'), 'dir')
const notes = { sha: execFileSync('git', ['rev-parse', 'HEAD'], { encoding: 'utf8' }).trim(), node: process.version, oldRelease: execFileSync('git', ['rev-parse', 'v0.2.0^{}'], { encoding: 'utf8' }).trim(), checks: [], browserWrites: [], browserErrors: [] }
let server, chrome, ws
const sleep = (ms) => new Promise((resolve) => setTimeout(resolve, ms))
async function stop(child) {
  if (!child || child.exitCode !== null) return
  await new Promise((resolve) => { child.once('exit', resolve); child.kill('SIGTERM') })
}
async function startApp(directory) {
  const code = `import app from ${JSON.stringify(path.join(directory, 'server/app.js'))}; const s=app.listen(0,'127.0.0.1',()=>console.log('H4_PORT='+s.address().port)); process.on('SIGTERM',()=>s.close(()=>process.exit(0)));`
  server = spawn(process.execPath, ['--input-type=module', '-e', code], { env: { ...process.env, TEST_DB_PATH: database } })
  let output = ''
  server.stdout.on('data', (data) => { output += data })
  server.stderr.on('data', (data) => { output += data })
  for (let n = 0; n < 100; n++) {
    const match = output.match(/H4_PORT=(\d+)/)
    if (match) return `http://127.0.0.1:${match[1]}`
    if (server.exitCode !== null) throw new Error(output)
    await sleep(50)
  }
  throw new Error('Server did not start: ' + output)
}
let base
async function api(url, method = 'GET', body) {
  const response = await fetch(base + '/api' + url, { method, headers: { 'Content-Type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) })
  const result = await response.json()
  assert.equal(result.success, true, JSON.stringify(result))
  return result.data
}
let seq = 0
const pending = new Map()
function cdp(method, params = {}) {
  return new Promise((resolve, reject) => {
    const id = ++seq
    const timer = setTimeout(() => { pending.delete(id); reject(new Error('CDP timeout ' + method)) }, 10000)
    pending.set(id, { resolve, reject, timer }); ws.send(JSON.stringify({ id, method, params }))
  })
}
async function evaluate(expression) {
  const response = await cdp('Runtime.evaluate', { expression, returnByValue: true, awaitPromise: true })
  if (response.exceptionDetails) throw new Error(JSON.stringify(response.exceptionDetails))
  return response.result.value
}
async function until(expression) {
  for (let n = 0; n < 100; n++) { if (await evaluate(`!!(${expression})`)) return; await sleep(50) }
  throw new Error('DOM timeout: ' + expression)
}
const button = (text) => `[...document.querySelectorAll('button')].find(e=>e.textContent===${JSON.stringify(text)})`
const click = (text) => evaluate(`${button(text)}.click()`)
const read = (id) => evaluate(`document.getElementById(${JSON.stringify(id)}).value`)
async function fill(id, value) {
  await evaluate(`(()=>{const e=document.getElementById(${JSON.stringify(id)}); Object.getOwnPropertyDescriptor(e.tagName==='TEXTAREA'?HTMLTextAreaElement.prototype:HTMLInputElement.prototype,'value').set.call(e,${JSON.stringify(value)}); e.dispatchEvent(new Event('input',{bubbles:true}));})()`)
}
async function open(id, structured = true) {
  await cdp('Page.navigate', { url: base + '/bugs/' + id })
  await until(`document.getElementById(${JSON.stringify(structured ? 'bug-steps' : 'bug-description')}) && ${button('Save changes')} && !${button('Save changes')}.disabled`)
}
try {
  base = await startApp(old)
  const run = await api('/test-runs/1')
  const source = run.results.find((r) => r.result === 'failed')
  assert.ok(source)
  const descriptions = [
    'Steps: Open the page\nExpected: Show the form\nActual: No form',
    'Steps: Open 😀\nthen click\nExpected: Forma\nžalia\nActual: Nieko 🐛',
    'Legacy text 😀\nDo not split or erase',
    'Steps: Open the page\nExpected: Example\nExpected: Show the form\nActual: No form',
  ]
  const fixtures = []
  for (let i = 0; i < descriptions.length; i++) fixtures.push(await api('/bugs', 'POST', { title: `H4 synthetic old fixture ${i}`, description: descriptions[i], severity: 'Major', sourceResultId: source.id }))
  notes.fixturesBefore = fixtures
  await stop(server)
  base = await startApp(root)
  for (const fixture of fixtures) assert.deepEqual(await api('/bugs/' + fixture.id), fixture)
  notes.checks.push('Four fixtures created by v0.2.0 HTTP API read identically after current app opens the same SQLite database')
  const profile = path.join(temp, 'chrome-profile')
  chrome = spawn('/opt/google/chrome/chrome', ['--headless=new', '--no-sandbox', '--disable-gpu', '--remote-debugging-port=0', '--user-data-dir=' + profile, 'about:blank'], { stdio: 'ignore' })
  const portFile = path.join(profile, 'DevToolsActivePort')
  for (let n = 0; n < 100 && !fs.existsSync(portFile); n++) await sleep(50)
  const port = fs.readFileSync(portFile, 'utf8').split('\n')[0]
  const targets = await (await fetch(`http://127.0.0.1:${port}/json/list`)).json()
  ws = new WebSocket(targets.find((t) => t.type === 'page').webSocketDebuggerUrl)
  await new Promise((resolve, reject) => { ws.onopen = resolve; ws.onerror = reject })
  ws.onmessage = ({ data }) => {
    const message = JSON.parse(data)
    if (message.id) {
      const call = pending.get(message.id)
      if (call) { clearTimeout(call.timer); pending.delete(message.id); message.error ? call.reject(new Error(JSON.stringify(message.error))) : call.resolve(message.result) }
    }
    if (message.method === 'Network.requestWillBeSent' && ['POST', 'PUT'].includes(message.params.request.method) && message.params.request.url.includes('/api/bugs')) notes.browserWrites.push({ method: message.params.request.method, body: JSON.parse(message.params.request.postData) })
    if (message.method === 'Runtime.exceptionThrown') notes.browserErrors.push(message.params.exceptionDetails.text)
  }
  await cdp('Page.enable'); await cdp('Runtime.enable'); await cdp('Network.enable')
  notes.browser = await cdp('Browser.getVersion')
  const canonical = fixtures[0]
  await open(canonical.id)
  assert.equal(await read('bug-steps'), 'Open the page')
  assert.equal(await read('bug-expected'), 'Show the form')
  assert.equal(await read('bug-actual'), 'No form')
  assert.equal(notes.browserWrites.length, 0)
  await fill('bug-expected', 'Changed expected 😀'); await click('Save changes')
  await until("document.body.textContent.includes('Bug changes saved successfully.')")
  const saved = await api('/bugs/' + canonical.id)
  assert.equal(saved.description, 'Steps: Open the page\nExpected: Changed expected 😀\nActual: No form')
  for (const key of ['id', 'testCaseId', 'sourceResultId', 'sourceRunId', 'createdAt']) assert.equal(saved[key], canonical[key])
  assert.deepEqual(notes.browserWrites[0].body, { title: canonical.title, description: saved.description, severity: 'Major', status: 'open', testCaseId: canonical.testCaseId })
  await open(canonical.id)
  assert.equal(await read('bug-expected'), 'Changed expected 😀')
  await cdp('Emulation.setDeviceMetricsOverride', { width: 1280, height: 1100, deviceScaleFactor: 1, mobile: false })
  const screenshot = await cdp('Page.captureScreenshot', { captureBeyondViewport: true })
  fs.writeFileSync(path.join(out, 'after-editor.png'), Buffer.from(screenshot.data, 'base64'))
  notes.checks.push('Real Chrome independent Expected edit saved/reopened; exact complete PUT and immutable identity verified; after-editor.png captured')
  await open(fixtures[1].id)
  assert.equal(await read('bug-steps'), 'Open 😀\nthen click')
  assert.equal(await read('bug-expected'), 'Forma\nžalia')
  await fill('bug-actual', 'Nauja 🐛\nno response'); await click('Save changes')
  await until("document.body.textContent.includes('Bug changes saved successfully.')")
  await open(fixtures[1].id)
  assert.equal(await read('bug-actual'), 'Nauja 🐛\nno response')
  notes.checks.push('Positive multiline Unicode old fixture edits and reopens with exact intended values')
  for (const fixture of fixtures.slice(2)) {
    await open(fixture.id, false)
    assert.equal(await read('bug-description'), fixture.description)
    const writes = notes.browserWrites.length
    await click('Convert to three fields')
    for (const triple of [
      ['Open the page', 'Example\nExpected: Show the form', 'No form'],
      ['Open the page\nExpected: Example', 'Show the form', 'No form'],
    ]) {
      for (const [i, id] of ['bug-steps', 'bug-expected', 'bug-actual'].entries()) await fill(id, triple[i])
      await click('Save changes'); await until("document.getElementById('error-steps')")
      assert.equal(await evaluate('document.activeElement.id'), 'bug-steps')
      assert.deepEqual(await evaluate("['bug-steps','bug-expected','bug-actual'].map(id=>document.getElementById(id).value)"), triple)
      assert.equal(notes.browserWrites.length, writes)
    }
    await click('Return to Description (keep three-field draft)')
    assert.equal(await read('bug-description'), fixture.description)
    await fill('bug-title', fixture.title + ' edited'); await click('Save changes')
    await until("document.body.textContent.includes('Bug changes saved successfully.')")
    assert.equal((await api('/bugs/' + fixture.id)).description, fixture.description)
    await open(fixture.id, false)
    assert.equal(await read('bug-description'), fixture.description)
  }
  notes.checks.push('Raw and ambiguous old fixtures retained through explicit conversion/cancel and unrelated title save; both collision triples focused error with zero PUTs')
  const before = await api('/bugs/' + canonical.id)
  const rejected = await fetch(base + '/api/bugs/' + canonical.id, { method: 'PUT', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ title: before.title, description: '', severity: before.severity, status: before.status, testCaseId: before.testCaseId }) })
  assert.equal(rejected.status, 400)
  assert.deepEqual(await api('/bugs/' + canonical.id), before)
  notes.checks.push('Real HTTP invalid-description rejection preserves full resource including timestamps')
  const expected = []
  for (const fixture of fixtures) expected.push(await api('/bugs/' + fixture.id))
  await stop(server)
  const reopened = new Database(database, { readonly: true })
  try {
    notes.rowsAfterReopen = reopened.prepare('SELECT * FROM bugs ORDER BY id').all()
    assert.equal(notes.rowsAfterReopen.length, 4)
    for (const resource of expected) {
      const row = notes.rowsAfterReopen.find((r) => r.id === resource.id)
      assert.equal(row.description, resource.description)
      assert.equal(row.source_result_id, resource.sourceResultId)
      assert.equal(row.test_case_id, resource.testCaseId)
      assert.equal(row.created_at, resource.createdAt)
    }
    assert.equal(reopened.pragma('integrity_check', { simple: true }), 'ok')
    assert.deepEqual(reopened.pragma('foreign_key_check'), [])
  } finally { reopened.close() }
  notes.checks.push('Fresh SQLite connection after app stop preserves all four exact descriptions/source/case/created identities; integrity/FKs pass')
  assert.deepEqual(notes.browserErrors, [])
  notes.result = 'passed'
} finally {
  ws?.close()
  await stop(chrome); await stop(server)
  notes.finished = new Date().toISOString()
  fs.writeFileSync(path.join(out, 'browser-results.json'), JSON.stringify(notes, null, 2) + '\n')
  fs.rmSync(temp, { recursive: true, force: true })
}
console.log(JSON.stringify({ result: notes.result, checks: notes.checks, writes: notes.browserWrites.length, browserErrors: notes.browserErrors }, null, 2))
