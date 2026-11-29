import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BugDraftProvider } from '../components/BugDrafts.jsx'
import { validateBug } from '../components/BugFields.jsx'
import BugCreatePage from './BugCreatePage.jsx'
import BugDetailPage from './BugDetailPage.jsx'
import BugsListPage from './BugsListPage.jsx'
import TestRunDetailPage from './TestRunDetailPage.jsx'
import { createBug, getBug, listBugs, reconcileBugs, updateBug } from '../api/bugs.js'
import { getTestRun, updateTestRunResult } from '../api/test-runs.js'
vi.mock('../api/bugs.js', async (original) => ({ ...await original(), createBug: vi.fn(), getBug: vi.fn(), listBugs: vi.fn(), reconcileBugs: vi.fn(), updateBug: vi.fn() }))
vi.mock('../api/test-runs.js', () => ({ getTestRun: vi.fn(), updateTestRunResult: vi.fn() }))
const bug = { id: 17, title: 'Defect', description: 'Steps: do it\nExpected: works\nActual: fails', severity: 'Major', status: 'open', testCaseId: 3, sourceResultId: 42, sourceRunId: 7, createdAt: '2026-11-25T18:00:00Z', updatedAt: '2026-11-25T18:00:00Z' }
const run = { id: 7, suiteName: 'Suite', results: [{ id: 42, testCaseId: 3, testCaseTitle: 'Case', result: 'failed', notes: 'Evidence' }] }
function renderPage(path = '/bugs/new/7/42') {
  return render(<MemoryRouter initialEntries={[path]}><BugDraftProvider><Routes>
    <Route path="/bugs/new/:runId/:resultId" element={<BugCreatePage />} />
    <Route path="/bugs/:id" element={<BugDetailPage />} />
    <Route path="/bugs" element={<BugsListPage />} />
    <Route path="/test-runs/:id" element={<TestRunDetailPage />} />
  </Routes><Link to="/bugs/new/8/43">Alternate source</Link></BugDraftProvider></MemoryRouter>)
}
async function fill() {
  await screen.findByText(/Source result #42/)
  await waitFor(() => expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(false))
  for (const [label, value] of [['Title', ' Defect '], ['Steps to reproduce', 'do it'], ['Expected result', 'works'], ['Actual result', 'fails'], ['Severity', 'Major']]) fireEvent.change(screen.getByLabelText(`${label} (required)`), { target: { value } })
}
beforeEach(() => { getTestRun.mockResolvedValue(run); getBug.mockResolvedValue(bug); createBug.mockResolvedValue(bug); listBugs.mockResolvedValue({ items: [], page: 1, totalPages: 1, total: 0 }) })
afterEach(() => { cleanup(); vi.resetAllMocks() })
test('opening and marking failed create nothing; failed result entry uses result ID', async () => {
  updateTestRunResult.mockResolvedValue(run)
  renderPage('/test-runs/7?resultId=42')
  const link = await screen.findByRole('link', { name: 'Create Bug' })
  expect(link.getAttribute('href')).toBe('/bugs/new/7/42')
  await waitFor(() => expect(document.activeElement.id).toBe('result-42'))
  fireEvent.click(screen.getByRole('button', { name: 'Failed' }))
  await waitFor(() => expect(updateTestRunResult).toHaveBeenCalledTimes(1))
  fireEvent.click(link)
  await screen.findByRole('heading', { name: 'Create Bug' })
  expect(createBug).not.toHaveBeenCalled()
})
test('independent assembled-description fixture at 5,000 code points is submitted unchanged', async () => {
  renderPage(); await fill()
  const steps = '😀'.repeat(4971)
  const expectedDescription = `Steps: ${steps}\nExpected: b\nActual: c`
  expect([...expectedDescription].length).toBe(5000)
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Boundary defect' } })
  fireEvent.change(screen.getByLabelText('Steps to reproduce (required)'), { target: { value: steps } })
  fireEvent.change(screen.getByLabelText('Expected result (required)'), { target: { value: 'b' } })
  fireEvent.change(screen.getByLabelText('Actual result (required)'), { target: { value: 'c' } })
  fireEvent.submit(screen.getByRole('button', { name: 'Create Bug' }).closest('form'))
  await screen.findByText('Bug report created successfully.')
  expect(createBug).toHaveBeenCalledTimes(1)
  expect(createBug).toHaveBeenCalledWith({ title: 'Boundary defect', description: expectedDescription, severity: 'Major', sourceResultId: 42 })
})

test('independent assembled-description fixture at 5,001 code points shows an associated error, retains draft and sends no POST', async () => {
  renderPage(); await fill()
  const steps = '😀'.repeat(4972)
  const expectedDescription = `Steps: ${steps}\nExpected: b\nActual: c`
  expect([...expectedDescription].length).toBe(5001)
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Boundary defect' } })
  fireEvent.change(screen.getByLabelText('Steps to reproduce (required)'), { target: { value: steps } })
  fireEvent.change(screen.getByLabelText('Expected result (required)'), { target: { value: 'b' } })
  fireEvent.change(screen.getByLabelText('Actual result (required)'), { target: { value: 'c' } })
  fireEvent.submit(screen.getByRole('button', { name: 'Create Bug' }).closest('form'))
  const stepsField = screen.getByLabelText('Steps to reproduce (required)')
  const error = await screen.findByText('Reproduction details must fit within 5,000 characters.')
  expect(stepsField.getAttribute('aria-invalid')).toBe('true')
  expect(stepsField.getAttribute('aria-describedby')).toBe(error.id)
  expect(stepsField.value).toBe(steps)
  expect(screen.getByLabelText('Title (required)').value).toBe('Boundary defect')
  expect(screen.getByLabelText('Expected result (required)').value).toBe('b')
  expect(screen.getByLabelText('Actual result (required)').value).toBe('c')
  expect(createBug).not.toHaveBeenCalled()
})

test.each([
  ['Title', ' ', 'Enter a title of 1–200 characters.'],
  ['Severity', '', 'Select a severity.'],
  ['Steps to reproduce', ' \t ', 'Steps to reproduce is required.'],
  ['Expected result', ' \t ', 'Expected result is required.'],
  ['Actual result', ' \t ', 'Actual result is required.'],
])('invalid %s shows its visible field error, keeps entered values and sends no POST', async (label, value, message) => {
  renderPage(); await fill()
  const field = screen.getByLabelText(`${label} (required)`)
  fireEvent.change(field, { target: { value } })
  fireEvent.submit(screen.getByRole('button', { name: 'Create Bug' }).closest('form'))
  const error = await screen.findByText(message)
  expect(field.getAttribute('aria-invalid')).toBe('true')
  expect(field.getAttribute('aria-describedby')).toBe(error.id)
  expect(field.value).toBe(value)
  expect(screen.getByLabelText('Steps to reproduce (required)').value).toBe(label === 'Steps to reproduce' ? value : 'do it')
  expect(screen.getByLabelText('Expected result (required)').value).toBe(label === 'Expected result' ? value : 'works')
  expect(screen.getByLabelText('Actual result (required)').value).toBe(label === 'Actual result' ? value : 'fails')
  expect(createBug).not.toHaveBeenCalled()
})

test('validator rejects an unknown severity and counts title boundaries as Unicode code points', () => {
  expect(validateBug({ title: '😀'.repeat(200), description: 'details', severity: 'Major' })).toEqual({})
  expect(validateBug({ title: '😀'.repeat(201), description: 'details', severity: 'Major' })).toHaveProperty('title')
  expect(validateBug({ title: 'Defect', description: 'details', severity: 'Urgent' })).toEqual({ severity: 'Select a severity.' })
})

test('pending source load is visible and blocks the create POST until a valid source arrives', async () => {
  let resolveRun
  getTestRun.mockReturnValue(new Promise((resolve) => { resolveRun = resolve }))
  renderPage()
  await screen.findByText('Loading source…')
  const form = screen.getByRole('button', { name: 'Create Bug' }).closest('form')
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  fireEvent.submit(form)
  expect(createBug).not.toHaveBeenCalled()
  await act(async () => resolveRun(run))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(false))
  expect(createBug).not.toHaveBeenCalled()
})

test('failed source read stays blocked until explicit Refresh source succeeds', async () => {
  getTestRun.mockRejectedValueOnce(new Error('source offline')).mockResolvedValueOnce(run)
  renderPage()
  await screen.findByRole('alert')
  expect(screen.getByRole('alert').textContent).toBe('source offline')
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  expect(createBug).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Refresh source' }))
  await waitFor(() => expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(false))
  expect(getTestRun).toHaveBeenCalledTimes(2)
  expect(createBug).not.toHaveBeenCalled()
})

test('late source response after route change cannot replace the newly selected result', async () => {
  let resolveOldRun
  let resolveNewRun
  getTestRun.mockImplementation((id) => new Promise((resolve) => {
    if (id === '7') resolveOldRun = resolve
    else resolveNewRun = resolve
  }))
  renderPage()
  await waitFor(() => expect(getTestRun).toHaveBeenCalledWith('7'))
  fireEvent.click(screen.getByRole('link', { name: 'Alternate source' }))
  await waitFor(() => expect(getTestRun).toHaveBeenCalledWith('8'))
  await act(async () => resolveNewRun({ id: 8, results: [{ id: 43, testCaseId: 9, result: 'passed' }] }))
  expect(screen.getByRole('alert').textContent).toContain('currently passed')
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  await act(async () => resolveOldRun(run))
  expect(screen.getByRole('alert').textContent).toContain('currently passed')
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  fireEvent.submit(screen.getByRole('button', { name: 'Create Bug' }).closest('form'))
  expect(createBug).not.toHaveBeenCalled()
})
test('guards repeated form events and opens confirmed saved detail with success', async () => {
  let resolve
  createBug.mockReturnValue(new Promise((r) => { resolve = r }))
  renderPage(); await fill()
  const form = screen.getByRole('button', { name: 'Create Bug' }).closest('form')
  fireEvent.submit(form); fireEvent.submit(form)
  expect(createBug).toHaveBeenCalledTimes(1)
  expect(createBug).toHaveBeenCalledWith({ title: 'Defect', description: bug.description, severity: 'Major', sourceResultId: 42 })
  resolve(bug)
  await screen.findByText('Bug report created successfully.')
  expect((await screen.findByRole('link', { name: /Source result #42/ })).getAttribute('href')).toBe('/test-runs/7?resultId=42')
})
test.each([400, 404, 409])('preserves rejected draft on %s and displays server message', async (status) => {
  createBug.mockRejectedValue(Object.assign(new Error('Source or field rejected'), { rejected: true, status }))
  renderPage(); await fill(); fireEvent.click(screen.getByRole('button', { name: 'Create Bug' }))
  await screen.findByText(/Source or field rejected/)
  expect(screen.getByLabelText('Title (required)').value).toBe(' Defect ')
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(false)
})
test('uncertainty retains original payload across candidate navigation, failed reads and explicit resubmission', async () => {
  createBug.mockRejectedValue(new Error('lost'))
  reconcileBugs.mockRejectedValueOnce(new Error('offline')).mockResolvedValueOnce([{ bug, matches: true }, { bug: { ...bug, id: 18 }, matches: true }]).mockResolvedValue([])
  renderPage(); await fill(); fireEvent.click(screen.getByRole('button', { name: 'Create Bug' }))
  await screen.findByText(/The bug may have been saved/)
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Edited draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Check existing bugs' }))
  await screen.findByText(/Read failed: offline/)
  expect(screen.queryByRole('button', { name: /submit again despite/ })).toBe(null)
  fireEvent.click(screen.getByRole('button', { name: 'Check existing bugs' }))
  fireEvent.click(await screen.findByRole('link', { name: '#17 Defect' }))
  await screen.findByRole('heading', { name: 'Bug #17' })
  fireEvent.click(screen.getByRole('link', { name: 'Return to retained draft' }))
  expect(screen.getByLabelText('Title (required)').value).toBe('Edited draft')
  expect(createBug).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Check existing bugs' }))
  await screen.findByText('No existing bugs found.')
  expect(reconcileBugs.mock.calls[2][0].payload.title).toBe('Defect')
  expect(createBug).toHaveBeenCalledTimes(1)
  createBug.mockResolvedValue(bug)
  fireEvent.click(screen.getByRole('button', { name: /submit again despite duplicate risk/ }))
  await screen.findByText('Bug report created successfully.')
  expect(createBug).toHaveBeenCalledTimes(2)
  expect(createBug.mock.calls[1][0].title).toBe('Edited draft')
})
test('complete update retains linked case and omits source fields; shows rejection and saved update', async () => {
  updateBug.mockRejectedValueOnce(Object.assign(new Error('Transition rejected'), { rejected: true })).mockResolvedValue({ ...bug, title: 'Edited', status: 'in-progress' })
  renderPage('/bugs/17')
  await screen.findByLabelText('Title (required)')
  await screen.findByText(/Current source outcome: failed/)
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Edited' } })
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'in-progress' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText('Transition rejected')
  expect(updateBug).toHaveBeenCalledWith('17', { title: 'Edited', description: bug.description, severity: 'Major', status: 'in-progress', testCaseId: 3 })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText('Bug changes saved successfully.')
})
test('list read failure can be refreshed to empty state', async () => {
  listBugs.mockRejectedValueOnce(new Error('offline')).mockResolvedValue({ items: [], page: 1, totalPages: 1, total: 0 })
  renderPage('/bugs')
  await screen.findByText('Read failed: offline')
  fireEvent.click(screen.getByRole('button', { name: 'Refresh bugs' }))
  await screen.findByText('No bugs found.')
})
test('uncertain PUT blocks another write until fresh detail read and retains edited draft', async () => {
  updateBug.mockRejectedValue(new Error('lost update response'))
  renderPage('/bugs/17')
  await screen.findByLabelText('Title (required)')
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Retain update draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText(/The update may have been saved/)
  expect(screen.getByRole('button', { name: 'Save changes' }).disabled).toBe(true)
  getBug.mockRejectedValueOnce(new Error('offline'))
  fireEvent.click(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }))
  await screen.findByText('Read failed: offline')
  expect(screen.getByRole('button', { name: 'Save changes' }).disabled).toBe(true)
  fireEvent.click(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }))
  await screen.findByRole('button', { name: 'Use refreshed saved version' })
  expect(screen.getByRole('button', { name: 'Save changes' }).disabled).toBe(true)
  expect(screen.getByLabelText('Title (required)').value).toBe('Retain update draft')
  expect(updateBug).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Keep my draft — allow an explicit overwrite' }))
  expect(screen.getByRole('button', { name: 'Save changes' }).disabled).toBe(false)
  expect(updateBug).toHaveBeenCalledTimes(1)
  updateBug.mockResolvedValue({ ...bug, title: 'Retain update draft' })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText('Bug changes saved successfully.')
  expect(updateBug).toHaveBeenCalledTimes(2)
})
test('committed PUT with lost response requires explicit adoption of fresh server version', async () => {
  updateBug.mockImplementation(async () => {
    getBug.mockResolvedValue({ ...bug, title: 'Committed update', status: 'in-progress' })
    throw new Error('response lost after commit')
  })
  renderPage('/bugs/17')
  await screen.findByLabelText('Title (required)')
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Committed update' } })
  fireEvent.change(screen.getByLabelText('Status'), { target: { value: 'in-progress' } })
  fireEvent.click(screen.getByRole('button', { name: 'Save changes' }))
  await screen.findByText(/The update may have been saved/)
  // A subsequent local edit must not be silently sent over the committed version.
  fireEvent.change(screen.getByLabelText('Title (required)'), { target: { value: 'Later unsaved draft' } })
  fireEvent.click(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }))
  await screen.findByRole('button', { name: 'Use refreshed saved version' })
  expect(screen.getByRole('heading', { name: 'Committed update' })).toBeTruthy()
  expect(screen.getByLabelText('Title (required)').value).toBe('Later unsaved draft')
  expect(screen.getByRole('button', { name: 'Save changes' }).disabled).toBe(true)
  fireEvent.submit(screen.getByRole('button', { name: 'Save changes' }).closest('form'))
  expect(updateBug).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: 'Use refreshed saved version' }))
  expect(screen.getByLabelText('Title (required)').value).toBe('Committed update')
  expect(screen.getByLabelText('Status').value).toBe('in-progress')
  expect(updateBug).toHaveBeenCalledTimes(1)
})
test('failed detail/source reads stay visible until an explicit refresh recovers them', async () => {
  getBug.mockRejectedValueOnce(new Error('detail unavailable'))
  renderPage('/bugs/17')
  await screen.findByText('Read failed: detail unavailable')
  getTestRun.mockRejectedValueOnce(new Error('source unavailable'))
  fireEvent.click(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }))
  await screen.findByText(/Source read failed: source unavailable/)
  expect(screen.getByRole('link', { name: /Source result #42/ })).toBeTruthy()
  getTestRun.mockResolvedValueOnce(run)
  fireEvent.click(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }))
  await screen.findByText(/Current source outcome: failed/)
  expect(getTestRun).toHaveBeenCalledTimes(2)
})
test('missing source prevents submission and offers refresh', async () => {
  getTestRun.mockResolvedValue({ ...run, results: [] })
  renderPage()
  await screen.findByText('The selected test result was not found.')
  expect(screen.getByRole('button', { name: 'Create Bug' }).disabled).toBe(true)
  expect(createBug).not.toHaveBeenCalled()
})
