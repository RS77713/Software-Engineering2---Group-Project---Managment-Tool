import { act, cleanup, fireEvent, render, screen } from '@testing-library/react'
import { MemoryRouter } from 'react-router-dom'
import { afterEach, beforeEach, describe, expect, test, vi } from 'vitest'
import App from './App.jsx'

const commitSha = '0123456789abcdef0123456789abcdef01234567'
const unavailable = 'Release identity unavailable'
const identity = { success: true, data: { commitSha }, error: null }

function response(body, status = 200) {
  return { status, ok: status === 200, json: async () => body }
}

async function renderHome() {
  await act(async () => {
    render(
      <MemoryRouter initialEntries={['/']}>
        <App />
      </MemoryRouter>
    )
  })
}

describe('App baseline navigation', () => {
  const releaseRequest = vi.fn()

  beforeEach(() => {
    releaseRequest.mockReset().mockResolvedValue(response(identity))
    vi.stubGlobal('fetch', vi.fn(async (url) => {
      if (url === '/api/health') {
        return response({ success: true, data: { status: 'ok' }, error: null })
      }
      if (url === '/api/release-info') return releaseRequest()
      return response({ success: false, data: null, error: 'Unexpected path' }, 404)
    }))
  })

  afterEach(() => {
    cleanup()
    vi.unstubAllGlobals()
  })

  test('renders the home page and the baseline and Bug navigation links', async () => {
    await renderHome()
    expect(screen.getByRole('heading', { name: 'QA Management Tool' })).toBeTruthy()
    for (const name of ['Home', 'Dashboard', 'Test Cases', 'Test Suites', 'Test Runs', 'Bugs']) {
      expect(screen.getByRole('link', { name })).toBeTruthy()
    }
  })

  test('does not advertise functionality outside the agreed scope', async () => {
    await renderHome()
    for (const name of ['Settings', 'Reports', 'Flaky Tests']) {
      expect(screen.queryByRole('link', { name })).toBeNull()
    }
  })

  test('displays the exact server commit alongside health', async () => {
    await renderHome()
    expect(screen.getByText(commitSha)).toBeTruthy()
    expect(screen.queryByText(unavailable)).toBeNull()
    expect(screen.getByText('ok')).toBeTruthy()
  })

  test.each([
    ['HTTP 404', response(identity, 404)],
    ['missing response', undefined],
    ['missing body', response(undefined)],
    ['malformed JSON', { status: 200, json: async () => { throw new SyntaxError('Invalid JSON') } }],
    ['missing envelope field', response({ success: true, data: { commitSha } })],
    ['unsuccessful envelope', response({ ...identity, success: false })],
    ['missing commit field', response({ ...identity, data: {} })],
    ['unknown commit', response({ ...identity, data: { commitSha: null } })],
    ['uppercase commit', response({ ...identity, data: { commitSha: commitSha.toUpperCase() } })],
    ['short commit', response({ ...identity, data: { commitSha: commitSha.slice(0, 7) } })],
    ['commit with trailing whitespace', response({ ...identity, data: { commitSha: `${commitSha}\n` } })],
  ])('keeps health and shows unavailable for %s', async (_label, releaseResponse) => {
    releaseRequest.mockResolvedValue(releaseResponse)
    await renderHome()
    expect(releaseRequest).toHaveBeenCalledTimes(1)
    expect(screen.getByText(unavailable)).toBeTruthy()
    expect(screen.queryByText('Running server commit:')).toBeNull()
    expect(screen.getByText('ok')).toBeTruthy()
  })

  test('can navigate and does not retain the old commit after a failed request on return', async () => {
    releaseRequest.mockResolvedValueOnce(response(identity)).mockRejectedValueOnce(new Error('Network failed'))
    await renderHome()
    expect(screen.getByText(commitSha)).toBeTruthy()

    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Enter the dashboard' })))
    expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeTruthy()

    await act(async () => fireEvent.click(screen.getByRole('link', { name: 'Home' })))
    expect(releaseRequest).toHaveBeenCalledTimes(2)
    expect(screen.getByText(unavailable)).toBeTruthy()
    expect(screen.queryByText(commitSha)).toBeNull()
    expect(screen.getByText('ok')).toBeTruthy()
  })
})
