import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BugDraftProvider } from '../components/BugDrafts.jsx'
import BugCreatePage from './BugCreatePage.jsx'

// Real form and API modules; only transport is replaced. These are jsdom tests.
const source = (id = 42, result = 'failed') => ({ results: [{ id, testCaseId: 3, result }] })
const response = (data, status = 200) => ({ status, json: async () => ({ success: true, data, error: null }) })
const deferred = () => { let resolve, reject; const promise = new Promise((a, b) => { resolve = a; reject = b }); return { promise, resolve, reject } }
let transport
const writes = () => transport.mock.calls.filter(([, options]) => ['POST', 'PUT'].includes(options?.method))
function open() {
  render(<MemoryRouter initialEntries={['/bugs/new/7/42']}><BugDraftProvider><Routes>
    <Route path="/bugs/new/:runId/:resultId" element={<BugCreatePage />} />
    <Route path="/bugs/:id" element={<p>Saved destination</p>} />
    <Route path="/elsewhere" element={<p>Other route</p>} />
  </Routes><Link to="/bugs/new/8/43">Other source</Link><Link to="/bugs/new/7/42">Original source</Link><Link to="/elsewhere">Leave form</Link></BugDraftProvider></MemoryRouter>)
}
const labels = { title: 'Title', steps: 'Steps to reproduce', expected: 'Expected result', actual: 'Actual result', severity: 'Severity' }
const field = (name) => screen.getByLabelText(`${labels[name]} (required)`)
const valid = { title: ' Boundary defect ', steps: ' do it ', expected: ' works ', actual: ' fails ', severity: 'Major' }
function fill(values = valid) { for (const [name, value] of Object.entries(values)) fireEvent.change(field(name), { target: { value } }) }
function retained(values) {
  for (const [name, value] of Object.entries(values)) expect(field(name).value).toBe(value)
  expect(screen.getByText(/Source result #42 in run #7/)).toBeTruthy()
  expect(screen.getByRole('link', { name: 'Back to source result' }).getAttribute('href')).toBe('/test-runs/7?resultId=42')
}
const submit = () => fireEvent.submit(screen.getByRole('button', { name: 'Create Bug' }).closest('form'))
beforeEach(() => { transport = vi.fn().mockResolvedValue(response(source())); vi.stubGlobal('fetch', transport) })
afterEach(() => { cleanup(); vi.unstubAllGlobals() })

const tooLongSteps = '😀'.repeat(4972)
const oversized = `Steps: ${tooLongSteps}\nExpected: b\nActual: c`
test.each([
  ['title', ' ', 'Enter a title of 1–200 characters.'],
  ['title', '😀'.repeat(201), 'Enter a title of 1–200 characters.'],
  ['severity', '', 'Select a severity.'],
  ['severity', 'Urgent', 'Select a severity.'],
  ['steps', ' \t ', 'Steps to reproduce is required.'],
  ['expected', ' \t ', 'Expected result is required.'],
  ['actual', ' \t ', 'Actual result is required.'],
  ['description boundary', tooLongSteps, 'Reproduction details must fit within 5,000 characters.'],
])('request boundary: invalid %s (%#) retains every field/source and issues zero writes', async (name, value, message) => {
  open(); await screen.findByText(/Source result #42/)
  // Flush the real source API promise before submitting.
  await screen.findByRole('button', { name: 'Create Bug' })
  await act(async () => {})
  const values = name === 'description boundary' ? { ...valid, steps: value, expected: 'b', actual: 'c' } : { ...valid, [name]: value }
  if (name === 'severity' && value === 'Urgent') {
    // Deliberately injected invalid DOM option: robustness check, not a normal select choice.
    field('severity').add(new Option('Urgent', 'Urgent'))
  }
  if (name === 'description boundary') expect(Array.from(oversized).length).toBe(5001)
  fill(values); submit()
  const error = await screen.findByText(message)
  const invalid = field(name === 'description boundary' ? 'steps' : name)
  expect(invalid.getAttribute('aria-invalid')).toBe('true')
  expect(invalid.getAttribute('aria-describedby')).toBe(error.id)
  expect(document.activeElement).toBe(invalid)
  retained(values)
  expect(transport.mock.calls.some(([url]) => url === '/api/test-runs/7')).toBe(true)
  expect(writes()).toEqual([])
})

test.each([1, 200])('request boundary: %i-code-point title and independent 5,000 description permit exactly one POST', async (length) => {
  const steps = '😀'.repeat(4971)
  const description = `Steps: ${steps}\nExpected: b\nActual: c`
  expect(Array.from(description).length).toBe(5000)
  const title = '😀'.repeat(length)
  transport.mockImplementation(async (url, options) => {
    if (url !== '/api/bugs') return response(source())
    return response({ id: 17, ...JSON.parse(options.body), status: 'open', testCaseId: 3, sourceRunId: 7, createdAt: '2026-11-29T00:00:00Z', updatedAt: '2026-11-29T00:00:00Z' }, 201)
  })
  open(); await act(async () => {})
  fill({ ...valid, title, steps, expected: 'b', actual: 'c' }); submit()
  await screen.findByText('Saved destination')
  expect(writes()).toHaveLength(1)
  expect(writes()[0][0]).toBe('/api/bugs')
  expect(writes()[0][1].method).toBe('POST')
  expect(JSON.parse(writes()[0][1].body)).toEqual({ title, description, severity: 'Major', sourceResultId: 42 })
})

test('failed read and explicit pending refresh preserve all draft fields and source with zero writes', async () => {
  const refresh = deferred()
  transport.mockRejectedValueOnce(new Error('offline')).mockReturnValueOnce(refresh.promise)
  open(); await screen.findByText('offline'); fill()
  submit(); expect(writes()).toEqual([])
  fireEvent.click(screen.getByRole('button', { name: 'Refresh source' }))
  expect(screen.queryByText('offline')).toBe(null)
  expect(screen.getByText('Loading source…')).toBeTruthy()
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  retained(valid); submit()
  await act(async () => refresh.resolve(response(source())))
  expect(screen.queryByText('Loading source…')).toBe(null)
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(false)
  retained(valid); expect(transport).toHaveBeenCalledTimes(2); expect(writes()).toEqual([])
})

test.each([
  ['initial', 'success', 'pending'], ['initial', 'failure', 'pending'],
  ['initial', 'success', 'failed'], ['initial', 'failure', 'failed'],
  ['refresh', 'success', 'pending'], ['refresh', 'failure', 'pending'],
  ['refresh', 'success', 'failed'], ['refresh', 'failure', 'failed'],
])('late %s %s cannot change new source %s state', async (kind, outcome, newState) => {
  const old = deferred(), current = deferred()
  transport.mockImplementation((url) => url.endsWith('/8') ? current.promise : old.promise)
  if (kind === 'refresh') transport.mockResolvedValueOnce(response(source()))
  open(); await act(async () => {})
  fill()
  if (kind === 'refresh') fireEvent.click(screen.getByRole('button', { name: 'Refresh source' }))
  fireEvent.click(screen.getByRole('link', { name: 'Other source' }))
  if (newState === 'failed') await act(async () => current.reject(new Error('current unavailable')))
  await act(async () => outcome === 'success' ? old.resolve(response(source())) : old.reject(new Error('stale error')))
  expect(screen.getByText(/Source result #43 in run #8/)).toBeTruthy()
  expect(screen.queryByText('stale error')).toBe(null)
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  if (newState === 'pending') {
    expect(screen.getByText('Loading source…')).toBeTruthy()
    await act(async () => current.resolve(response(source(43))))
    expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(false)
    expect(screen.queryByText('Loading source…')).toBe(null)
  } else {
    expect(screen.getByRole('alert').textContent).toBe('current unavailable')
    expect(screen.queryByText('Loading source…')).toBe(null)
  }
  expect(writes()).toEqual([])
  fireEvent.click(screen.getByRole('link', { name: 'Original source' }))
  await act(async () => {})
  retained(valid); expect(writes()).toEqual([])
})

test.each(['success', 'failure'])('late refresh %s after leaving form does not affect current route or write', async (outcome) => {
  const old = deferred()
  transport.mockResolvedValueOnce(response(source())).mockReturnValueOnce(old.promise)
  open(); await act(async () => {}); fill()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh source' }))
  fireEvent.click(screen.getByRole('link', { name: 'Leave form' }))
  await act(async () => outcome === 'success' ? old.resolve(response(source())) : old.reject(new Error('stale error')))
  expect(screen.getByText('Other route')).toBeTruthy()
  expect(screen.queryByRole('alert')).toBe(null)
  expect(screen.queryByText('Loading source…')).toBe(null)
  expect(writes()).toEqual([])
})

test.each([['missing', { results: [] }, 'The selected test result was not found.'], ['nonfailed', source(42, 'passed'), 'This result is currently passed. A failed result is required.']])('%s source blocks actual request boundary', async (_, data, message) => {
  transport.mockResolvedValue(response(data))
  open(); await screen.findByText(message); fill(); submit()
  retained(valid)
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  expect(writes()).toEqual([])
})
