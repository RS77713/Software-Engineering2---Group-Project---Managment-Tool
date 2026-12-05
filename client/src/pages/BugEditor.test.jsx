import { act, cleanup, fireEvent, render, screen, waitFor } from '@testing-library/react'
import { Link, MemoryRouter, Route, Routes } from 'react-router-dom'
import { afterEach, beforeEach, expect, test, vi } from 'vitest'
import { BugDraftProvider } from '../components/BugDrafts.jsx'
import { decodeDescription } from '../components/bug-description.js'
import BugDetailPage from './BugDetailPage.jsx'
import { getBug, updateBug } from '../api/bugs.js'
import { getTestRun } from '../api/test-runs.js'
vi.mock('../api/bugs.js', async (original) => ({ ...await original(), getBug: vi.fn(), updateBug: vi.fn() }))
vi.mock('../api/test-runs.js', () => ({ getTestRun: vi.fn() }))
const canonical = 'Steps: Open the page\nExpected: Show the form\nActual: No form'
const collision = 'Steps: Open the page\nExpected: Example\nExpected: Show the form\nActual: No form'
const bug = { id: 17, title: 'Defect', description: canonical, severity: 'Major', status: 'open', testCaseId: 10, sourceResultId: 50, sourceRunId: 40, createdAt: '2026-12-03T10:00:00Z', updatedAt: '2026-12-03T10:00:00Z' }
const labels = ['Steps to reproduce', 'Expected result', 'Actual result']
const field = (label) => screen.getByLabelText(`${label} (required)`)
const values = () => labels.map((label) => field(label).value)
const change = (label, value) => fireEvent.change(field(label), { target: { value } })
const save = () => fireEvent.submit(document.querySelector('form'))
async function open() {
  render(<MemoryRouter initialEntries={['/bugs/17']}><BugDraftProvider><Routes><Route path="/bugs/:id" element={<BugDetailPage />} /><Route path="/bugs" element={<Link to="/bugs/17">Reopen</Link>} /></Routes></BugDraftProvider></MemoryRouter>)
  await screen.findByLabelText('Title (required)')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }).disabled).toBe(false))
}
const refresh = () => fireEvent.click(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }))
beforeEach(() => {
  getBug.mockResolvedValue(bug)
  getTestRun.mockResolvedValue({ results: [{ id: 50, result: 'failed' }] })
  updateBug.mockImplementation(async (_id, payload) => {
    const saved = { ...bug, ...payload }
    getBug.mockResolvedValue(saved)
    return saved
  })
})
afterEach(() => { cleanup(); vi.resetAllMocks() })

test.each([[0, 'New steps'], [1, 'New expected'], [2, 'New actual']])('changes only reproduction field %s, sends complete payload and reopens', async (index, replacement) => {
  await open()
  expect(values()).toEqual(['Open the page', 'Show the form', 'No form'])
  expect(screen.getByRole('heading', { name: 'Steps to reproduce' })).toBeTruthy()
  change(labels[index], ` ${replacement} `)
  save()
  await screen.findByText('Bug changes saved successfully.')
  const intended = ['Open the page', 'Show the form', 'No form']; intended[index] = replacement
  expect(updateBug).toHaveBeenCalledExactlyOnceWith('17', { title: 'Defect', description: `Steps: ${intended[0]}\nExpected: ${intended[1]}\nActual: ${intended[2]}`, severity: 'Major', status: 'open', testCaseId: 10 })
  expect(screen.getByRole('link', { name: /Source result #50, run #40/ }).getAttribute('href')).toBe('/test-runs/40?resultId=50')
  expect(screen.getByRole('link', { name: 'Test case #10' })).toBeTruthy()
  expect(screen.getByText(/Created: 2026-12-03T10:00:00Z/)).toBeTruthy()
  fireEvent.click(screen.getByRole('link', { name: 'Back to bugs' }))
  fireEvent.click(screen.getByRole('link', { name: 'Reopen' }))
  await screen.findByLabelText('Title (required)')
  expect(values()).toEqual(intended)
  expect(updateBug).toHaveBeenCalledTimes(1)
})

test.each(labels)('required %s keeps inputs, associates error and focuses without PUT', async (label) => {
  await open(); change(label, ' \t '); save()
  expect(field(label).value).toBe(' \t ')
  expect(document.activeElement).toBe(field(label))
  expect(field(label).getAttribute('aria-invalid')).toBe('true')
  expect(document.getElementById(field(label).getAttribute('aria-describedby')).textContent).toContain('is required')
  expect(updateBug).not.toHaveBeenCalled()
})

test.each([5000, 5001])('independent assembled Unicode boundary %s', async (length) => {
  await open()
  const steps = '😀'.repeat(length - 29)
  const description = `Steps: ${steps}\nExpected: b\nActual: c`
  expect([...description]).toHaveLength(length)
  labels.forEach((label, i) => change(label, [steps, 'b', 'c'][i])); save()
  if (length === 5000) {
    await screen.findByText('Bug changes saved successfully.')
    expect(updateBug.mock.calls[0][1].description).toBe(description)
  } else {
    expect(values()).toEqual([steps, 'b', 'c'])
    expect(document.activeElement).toBe(field(labels[0]))
    expect(screen.getByText('Reproduction details must fit within 5,000 characters.')).toBeTruthy()
    expect(updateBug).not.toHaveBeenCalled()
  }
})

const legacyCases = ['Raw legacy 😀\nKeep all text', collision, 'Steps: a\nActual: c\nExpected: b', 'Steps: a\nExpected: b', 'Steps:  a\nExpected: b\nActual: c', 'Steps: a\nExpected: b\nActual: c\nExpected: repeated', 'Steps: a\nSteps: repeated\nExpected: b\nActual: c']
test.each(legacyCases)('legacy description survives unrelated save, refresh, navigation: %s', async (description) => {
  getBug.mockResolvedValue({ ...bug, description })
  await open()
  expect(field('Description').value).toBe(description)
  expect(screen.queryByLabelText('Steps to reproduce (required)')).toBe(null)
  expect(updateBug).not.toHaveBeenCalled()
  change('Title', 'Edited title'); refresh()
  await waitFor(() => expect(getBug).toHaveBeenCalledTimes(2))
  expect(field('Description').value).toBe(description)
  expect(field('Title').value).toBe('Edited title')
  await waitFor(() => expect(screen.getByRole('button', { name: 'Save changes' }).disabled).toBe(false))
  save(); await screen.findByText('Bug changes saved successfully.')
  expect(updateBug.mock.calls[0][1].description).toBe(description)
  fireEvent.click(screen.getByRole('link', { name: 'Back to bugs' }))
  fireEvent.click(screen.getByRole('link', { name: 'Reopen' }))
  await screen.findByLabelText('Description (required)')
  expect(field('Description').value).toBe(description)
  expect(updateBug).toHaveBeenCalledTimes(1)
})

test.each([
  ['Open the page', 'Example\nExpected: Show the form', 'No form'],
  ['Open the page\nExpected: Example', 'Show the form', 'No form'],
])('rejects literal collision triple with retained legacy original and conversion draft: %s', async (...inputs) => {
  getBug.mockResolvedValue({ ...bug, description: collision })
  await open()
  fireEvent.click(screen.getByRole('button', { name: 'Convert to three fields' }))
  labels.forEach((label, i) => change(label, inputs[i])); save()
  expect(values()).toEqual(inputs)
  expect(document.activeElement).toBe(field(labels[0]))
  expect(field(labels[0]).getAttribute('aria-invalid')).toBe('true')
  expect(document.getElementById(field(labels[0]).getAttribute('aria-describedby')).textContent).toBe('These details cannot be uniquely reopened as three fields. Revise label-like lines or return to Description.')
  expect(screen.getAllByText((_text, node) => node.tagName === 'PRE' && node.textContent === collision).length).toBeGreaterThan(0)
  expect(updateBug).not.toHaveBeenCalled()
  fireEvent.click(screen.getByRole('button', { name: 'Return to Description (keep three-field draft)' }))
  expect(field('Description').value).toBe(collision)
  fireEvent.click(screen.getByRole('button', { name: 'Convert to three fields' }))
  expect(values()).toEqual(inputs)
  expect(updateBug).not.toHaveBeenCalled()
})

test('positive multiline Unicode conversion survives rejected write then saves and reopens', async () => {
  const original = 'Original raw legacy text 😀'
  getBug.mockResolvedValue({ ...bug, description: original })
  updateBug.mockRejectedValueOnce(Object.assign(new Error('Rejected'), { rejected: true }))
  await open(); fireEvent.click(screen.getByRole('button', { name: 'Convert to three fields' }))
  const inputs = ['  Open 😀\nthen click  ', '  Forma\nžalia  ', '  Nieko 🐛  ']
  labels.forEach((label, i) => change(label, inputs[i])); save()
  await screen.findByText('Rejected')
  expect(values()).toEqual(inputs)
  expect(screen.getAllByText(original, { exact: true }).length).toBeGreaterThan(0)
  save(); await screen.findByText('Bug changes saved successfully.')
  expect(updateBug.mock.calls[1][1].description).toBe('Steps: Open 😀\nthen click\nExpected: Forma\nžalia\nActual: Nieko 🐛')
  fireEvent.click(screen.getByRole('link', { name: 'Back to bugs' })); fireEvent.click(screen.getByRole('link', { name: 'Reopen' }))
  await screen.findByLabelText('Steps to reproduce (required)')
  expect(values()).toEqual(inputs.map((s) => s.trim()))
})

test('structured collision on ordinary edit is rejected without a write', async () => {
  await open(); change(labels[1], 'Example\nExpected: Show the form'); save()
  expect(values()).toEqual(['Open the page', 'Example\nExpected: Show the form', 'No form'])
  const error = screen.getByText('These details cannot be uniquely reopened as three fields. Revise label-like lines.')
  const steps = field(labels[0])
  expect(document.activeElement).toBe(steps)
  expect(steps.getAttribute('aria-invalid')).toBe('true')
  expect(document.getElementById(steps.getAttribute('aria-describedby'))).toBe(error)
  expect(screen.queryByRole('button', { name: /Return to Description/ })).toBe(null)
  expect(updateBug).not.toHaveBeenCalled()
})

test('pending submit lock prevents duplicates and refresh; confirmed response restores fields', async () => {
  let resolve
  updateBug.mockReturnValue(new Promise((r) => { resolve = r }))
  await open(); change(labels[2], 'Pending actual'); save(); save()
  expect(updateBug).toHaveBeenCalledTimes(1)
  expect(field(labels[2]).closest('fieldset').disabled).toBe(true)
  expect(screen.getByRole('button', { name: 'Refresh saved details (keep draft)' }).disabled).toBe(true)
  await act(async () => resolve({ ...bug, description: 'Steps: Open the page\nExpected: Show the form\nActual: Pending actual' }))
  expect(values()).toEqual(['Open the page', 'Show the form', 'Pending actual'])
})

test.each([false, true])('uncertain conversion keeps original and fields through failed read, explicit choice adopt=%s', async (adopt) => {
  const original = 'legacy original'
  getBug.mockResolvedValue({ ...bug, description: original })
  updateBug.mockRejectedValue(new Error('lost response'))
  await open(); fireEvent.click(screen.getByRole('button', { name: 'Convert to three fields' }))
  labels.forEach((label, i) => change(label, ['Draft steps', 'Draft expected', 'Draft actual'][i])); save()
  await screen.findByText(/The update may have been saved/)
  getBug.mockRejectedValueOnce(new Error('offline')); refresh()
  await screen.findByText('Read failed: offline')
  expect(screen.queryByRole('button', { name: 'Use refreshed saved version' })).toBe(null)
  expect(values()).toEqual(['Draft steps', 'Draft expected', 'Draft actual'])
  getBug.mockResolvedValue({ ...bug, description: 'Steps: Server steps\nExpected: Server expected\nActual: Server actual' }); refresh()
  await screen.findByRole('button', { name: 'Use refreshed saved version' })
  expect(values()).toEqual(['Draft steps', 'Draft expected', 'Draft actual'])
  expect(screen.getByText(original, { exact: true })).toBeTruthy()
  save(); expect(updateBug).toHaveBeenCalledTimes(1)
  fireEvent.click(screen.getByRole('button', { name: adopt ? 'Use refreshed saved version' : 'Keep my draft — allow an explicit overwrite' }))
  expect(values()).toEqual(adopt ? ['Server steps', 'Server expected', 'Server actual'] : ['Draft steps', 'Draft expected', 'Draft actual'])
  expect(updateBug).toHaveBeenCalledTimes(1)
  if (!adopt) {
    save(); await waitFor(() => expect(updateBug).toHaveBeenCalledTimes(2))
    expect(updateBug.mock.calls[1][1]).toEqual({ title: 'Defect', description: 'Steps: Draft steps\nExpected: Draft expected\nActual: Draft actual', severity: 'Major', status: 'open', testCaseId: 10 })
  }
})

test('standalone complete update retains current case without adding source fields', async () => {
  getBug.mockResolvedValue({ ...bug, sourceResultId: null, sourceRunId: null, testCaseId: 22 })
  await open(); save(); await screen.findByText('Bug changes saved successfully.')
  expect(updateBug.mock.calls[0][1]).toEqual({ title: 'Defect', description: canonical, severity: 'Major', status: 'open', testCaseId: 22 })
})

test('lossless parser keeps unsupported formatting raw and permits multiline Unicode', () => {
  for (const text of legacyCases) expect(decodeDescription(text)).toBe(null)
  expect(decodeDescription('Steps: Open 😀\nthen click\nExpected: Forma\nžalia\nActual: Nieko 🐛')).toEqual({ steps: 'Open 😀\nthen click', expected: 'Forma\nžalia', actual: 'Nieko 🐛' })
})

test('legacy raw edits and conversion cancellation retain exact original until success; leaving does not write', async () => {
  const original = 'Original 😀\nExpected: embedded raw line'
  getBug.mockResolvedValue({ ...bug, description: original })
  await open(); change('Description', 'Edited raw draft')
  fireEvent.click(screen.getByRole('button', { name: 'Convert to three fields' }))
  labels.forEach((label, i) => change(label, ['unsaved steps', 'unsaved expected', 'unsaved actual'][i]))
  expect(screen.getAllByText((_text, node) => node.tagName === 'PRE' && node.textContent === original)).toHaveLength(2)
  fireEvent.click(screen.getByRole('button', { name: 'Return to Description (keep three-field draft)' }))
  expect(field('Description').value).toBe('Edited raw draft')
  fireEvent.click(screen.getByRole('link', { name: 'Back to bugs' })); fireEvent.click(screen.getByRole('link', { name: 'Reopen' }))
  await screen.findByLabelText('Description (required)')
  expect(field('Description').value).toBe(original)
  expect(updateBug).not.toHaveBeenCalled()
})

test('late refresh cannot replace a different route or enable stale recovery choices', async () => {
  updateBug.mockRejectedValue(new Error('lost'))
  await open(); change(labels[0], 'Draft'); save()
  await screen.findByText(/The update may have been saved/)
  let resolve
  getBug.mockReturnValueOnce(new Promise((r) => { resolve = r }))
  refresh()
  await waitFor(() => expect(getBug).toHaveBeenCalledTimes(2))
  expect(screen.queryByRole('button', { name: 'Use refreshed saved version' })).toBe(null)
  fireEvent.click(screen.getByRole('link', { name: 'Back to bugs' }))
  await act(async () => resolve({ ...bug, title: 'Stale response' }))
  expect(screen.queryByRole('heading', { name: 'Stale response' })).toBe(null)
  expect(updateBug).toHaveBeenCalledTimes(1)
})
