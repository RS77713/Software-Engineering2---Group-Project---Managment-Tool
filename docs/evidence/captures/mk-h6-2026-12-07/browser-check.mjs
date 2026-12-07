import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { readFile, writeFile } from 'node:fs/promises'
import http from 'node:http'
import { createRequire } from 'node:module'
import path from 'node:path'
import { setTimeout as sleep } from 'node:timers/promises'
import { pathToFileURL } from 'node:url'

const [root, clientCheckout, clientTree, h5Sha, candidateSha, screenshot, runId] = process.argv.slice(2)
const express = createRequire(path.join(clientCheckout, 'package.json'))('express')
const clientDist = path.join(clientCheckout, 'client/dist')
const unavailable = 'Release identity unavailable'
const health = { success: true, data: { status: 'ok' }, error: null }
const log = (event, data) => console.log(JSON.stringify({ ...data, event }))

async function waitFor(check, description) {
  const deadline = Date.now() + 15000
  while (Date.now() < deadline) {
    const value = await check()
    if (value) return value
    await sleep(50)
  }
  throw new Error(`Timed out waiting for ${description}`)
}

async function serveClient(upstream) {
  const app = express()
  app.use('/api', (req, res) => {
    const request = http.request(new URL(req.originalUrl, upstream), {
      method: req.method,
    }, (response) => {
      res.writeHead(response.statusCode, response.headers)
      response.pipe(res)
    })
    request.on('error', () => res.sendStatus(502))
    request.end()
  })
  app.use(express.static(clientDist))
  app.get('*', (_req, res) => res.sendFile(path.join(clientDist, 'index.html')))
  const server = app.listen(0, '127.0.0.1')
  await once(server, 'listening')
  return server
}

const profile = path.join(root, 'evidence', `chrome-profile-${runId}`)
const chrome = spawn('google-chrome', [
  '--headless=new', '--disable-gpu', '--no-sandbox', '--no-first-run',
  '--remote-debugging-port=0', `--user-data-dir=${profile}`, 'about:blank',
], { stdio: ['ignore', 'ignore', 'inherit'] })
const chromeExit = once(chrome, 'exit')
let ws

try {
  const debugPort = await waitFor(async () => {
    if (chrome.exitCode !== null) throw new Error(`Chrome exited ${chrome.exitCode}`)
    const content = await readFile(path.join(profile, 'DevToolsActivePort'), 'utf8').catch(() => '')
    return content.split('\n')[0]
  }, 'Chrome DevTools')
  const tabs = await fetch(`http://127.0.0.1:${debugPort}/json/list`).then((r) => r.json())
  ws = new WebSocket(tabs.find(({ type }) => type === 'page').webSocketDebuggerUrl)
  await once(ws, 'open')

  let id = 0
  const responses = []
  const exceptions = []
  ws.addEventListener('message', ({ data }) => {
    const event = JSON.parse(data)
    if (event.method === 'Network.responseReceived') responses.push(event.params.response)
    if (event.method === 'Runtime.exceptionThrown') exceptions.push(event.params.exceptionDetails.text)
  })
  async function send(method, params = {}) {
    const requestId = ++id
    const reply = new Promise((resolve, reject) => {
      const receive = ({ data }) => {
        const message = JSON.parse(data)
        if (message.id !== requestId) return
        ws.removeEventListener('message', receive)
        if (message.error) reject(new Error(JSON.stringify(message.error)))
        else resolve(message.result)
      }
      ws.addEventListener('message', receive)
    })
    ws.send(JSON.stringify({ id: requestId, method, params }))
    return reply
  }
  async function evaluate(expression) {
    const { result, exceptionDetails } = await send('Runtime.evaluate', { expression, returnByValue: true })
    assert.equal(exceptionDetails, undefined)
    return result.value
  }
  const homeState = () => evaluate(`({
    path: location.pathname,
    heading: document.querySelector('.app h1')?.innerText,
    commit: document.querySelector('.app-footer-status code')?.innerText ?? null,
    status: document.querySelector('.app-footer-status strong')?.innerText,
    text: document.querySelector('.app-footer-status')?.innerText,
  })`)

  await send('Page.enable')
  await send('Network.enable')
  await send('Runtime.enable')
  await send('Emulation.setDeviceMetricsOverride', {
    width: 1280, height: 800, deviceScaleFactor: 1, mobile: false,
  })
  await send('Emulation.setEmulatedMedia', { features: [{ name: 'prefers-reduced-motion', value: 'reduce' }] })
  log('browser', { product: (await send('Browser.getVersion')).product, clientTree })

  for (const [name, sha, expectedStatus] of [['h5', h5Sha, 404], ['candidate', candidateSha, 200]]) {
    const tool = await import(pathToFileURL(path.join(root, 'artifacts', name, 'scripts/h5-recovery.mjs')))
    const receipt = path.join(root, 'evidence', `artifact-${name}.json`)
    const artifact = await readFile(receipt, 'utf8').then(JSON.parse).catch((error) => {
      if (error.code !== 'ENOENT') throw error
      return tool.registerArtifact({ root, name, sha })
    })
    assert.equal(artifact.sourceSha, sha)
    const { store } = await tool.createStore({ root, name: `${name}-home-${runId}` })
    const before = await tool.inspectStore({ root, store })
    const instance = await tool.startManaged({ root, artifact: name, store })
    log('managed-ready', { name, ...instance.ready })
    let server

    try {
      assert.equal(instance.ready.artifact.sourceSha, artifact.sourceSha)
      const apiHealth = await fetch(instance.ready.url + '/api/health')
      assert.equal(apiHealth.status, 200)
      assert.deepEqual(await apiHealth.json(), health)
      const release = await fetch(instance.ready.url + '/api/release-info')
      const releaseText = await release.text()
      assert.equal(release.status, expectedStatus)
      const releaseBody = expectedStatus === 200 ? JSON.parse(releaseText) : releaseText
      if (expectedStatus === 200) {
        assert.equal(release.headers.get('cache-control'), 'no-store')
        assert.deepEqual(releaseBody, { success: true, data: { commitSha: sha }, error: null })
      }
      log('direct-http', {
        name, healthStatus: apiHealth.status, health, releaseStatus: release.status,
        cacheControl: release.headers.get('cache-control'), contentType: release.headers.get('content-type'), releaseBody,
      })

      server = await serveClient(instance.ready.url)
      const origin = `http://127.0.0.1:${server.address().port}`
      await send('Page.navigate', { url: origin + '/' })
      await waitFor(() => responses.some(({ url, status }) => url === origin + '/api/release-info' && status === expectedStatus), 'browser release response')
      const page = await waitFor(async () => {
        const current = await homeState()
        if (current.heading !== 'QA Management Tool' || current.status !== 'ok') return null
        if (expectedStatus === 200 && current.commit === sha) return current
        if (expectedStatus === 404 && current.commit === null && current.text.split('\n').includes(unavailable)) return current
        return null
      }, 'Home health and release result')
      assert.equal(page.path, '/')
      log('home', { name, origin, browserReleaseStatus: expectedStatus, ...page })

      assert.equal(await evaluate(`Boolean(document.querySelector('a[aria-label="Enter the dashboard"]'))`), true)
      await evaluate(`document.querySelector('a[aria-label="Enter the dashboard"]').click()`)
      await waitFor(() => evaluate(`location.pathname === '/dashboard' && document.querySelector('h1')?.innerText === 'Dashboard'`), 'Dashboard route')
      await evaluate(`document.querySelector('nav a[href="/"]').click()`)
      const returned = await waitFor(async () => {
        const current = await homeState()
        return current.path === '/' && current.status === 'ok' && current.commit === page.commit &&
          current.text === page.text ? current : null
      }, 'return to Home with the same status and release result')
      log('navigation', { name, dashboard: '/dashboard', returnedTo: returned.path, commit: returned.commit })
      assert.deepEqual(exceptions, [])

      if (expectedStatus === 200) {
        assert.equal(await evaluate(`(() => {
          const code = document.querySelector('.app-footer-status code')
          const rect = code.getBoundingClientRect()
          return rect.width > 0 && rect.height > 0 && rect.bottom < innerHeight
        })()`), true)
        const image = await send('Page.captureScreenshot', { format: 'png' })
        await writeFile(screenshot, Buffer.from(image.data, 'base64'), { flag: 'wx' })
        log('screenshot', { file: path.basename(screenshot), commit: returned.commit })
      }
    } finally {
      if (server) {
        const closed = once(server, 'close')
        server.close()
        server.closeAllConnections()
        await closed
      }
      const stopped = await instance.stop()
      assert.equal(stopped.exitCode, 0)
      const after = await tool.inspectStore({ root, store })
      assert.deepEqual(after.logical, before.logical)
      log('managed-stopped', { name, ...stopped, logicalContentsUnchanged: true })
    }
  }
  log('integration-passed', { screenshots: 1 })
} finally {
  ws?.close()
  chrome.kill()
  await chromeExit
}
