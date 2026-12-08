import assert from 'node:assert/strict'
import fs from 'node:fs'

const expected = '17bf937dbbed3725198096d015626b77cbebf31c'
const targets = await (await fetch('http://127.0.0.1:9227/json/list')).json()
const page = targets.find((target) => target.type === 'page' && target.url === 'http://127.0.0.1:54719/')
assert.ok(page, 'replacement Home page is open in the isolated Chrome profile')

const socket = new WebSocket(page.webSocketDebuggerUrl)
await new Promise((resolve, reject) => {
  socket.addEventListener('open', resolve, { once: true })
  socket.addEventListener('error', reject, { once: true })
})
let nextId = 0
const pending = new Map()
socket.addEventListener('message', ({ data }) => {
  const message = JSON.parse(data)
  const request = pending.get(message.id)
  if (!request) return
  pending.delete(message.id)
  message.error ? request.reject(new Error(JSON.stringify(message.error))) : request.resolve(message.result)
})
function send(method, params = {}) {
  const id = ++nextId
  return new Promise((resolve, reject) => {
    pending.set(id, { resolve, reject })
    socket.send(JSON.stringify({ id, method, params }))
  })
}

await send('Page.enable')
await send('Emulation.setDeviceMetricsOverride', { width: 1440, height: 1000, deviceScaleFactor: 1, mobile: false })
let visibleText = ''
for (let attempt = 0; attempt < 20; attempt++) {
  const result = await send('Runtime.evaluate', { expression: 'document.body.innerText', returnByValue: true })
  visibleText = result.result.value || ''
  if (visibleText.includes(expected)) break
  await new Promise((resolve) => setTimeout(resolve, 250))
}
assert.ok(visibleText.includes(expected), `Home visible text contains expected release SHA ${expected}`)
const screenshot = await send('Page.captureScreenshot', { format: 'png', captureBeyondViewport: false })
fs.writeFileSync(process.argv[2], Buffer.from(screenshot.data, 'base64'))
fs.writeFileSync(process.argv[3], `url=${page.url}\ntitle=${page.title}\n${visibleText}\n`)
console.log(`PASS: Chrome Home visibly contains ${expected}; saved screenshot ${process.argv[2]}`)
socket.close()
