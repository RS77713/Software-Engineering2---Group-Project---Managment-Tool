import { useEffect, useState } from 'react'
import { Link } from 'react-router-dom'

function HomePage() {
  const [status, setStatus] = useState('checking...')
  const [commitSha, setCommitSha] = useState(null)

  useEffect(() => {
    fetch('/api/health')
      .then((res) => res.json())
      .then((body) => setStatus(body.data?.status ?? 'unknown'))
      .catch(() => setStatus('unreachable'))
  }, [])

  useEffect(() => {
    const controller = new AbortController()
    const { signal } = controller

    fetch('/api/release-info', { signal })
      .then((response) => response?.status === 200 ? response.json() : null)
      .catch(() => null)
      .then((body) => {
        const sha = body?.data?.commitSha
        if (!signal.aborted && body?.success === true && body.error === null &&
            typeof sha === 'string' && sha.length === 40 && /^[0-9a-f]+$/.test(sha)) {
          setCommitSha(sha)
        }
      })

    return () => controller.abort()
  }, [])

  const statusClass = status === 'checking...' ? 'status-loading' : status === 'unreachable' ? 'status-down' : 'status-ok'

  return (
    <main className="app">
      <Link to="/dashboard" className="app-hero-logo-link" aria-label="Enter the dashboard">
        <span className="app-hero-logo-glow" aria-hidden="true" />
        <span className="app-hero-logo-float">
          <img src="/favicon.svg" alt="" aria-hidden="true" className="app-hero-logo" />
        </span>
      </Link>
      <p className="app-hero-hint">Enter the Dashboard →</p>

      <div className="app-footer-status">
        <h1>QA Management Tool</h1>
        <p>
          Client (React) is running. Server status:{' '}
          <strong className={`data-readout ${statusClass}`}>{status}</strong>
        </p>
        <p>
          {commitSha
            ? <>Running server commit: <code className="data-readout">{commitSha}</code></>
            : 'Release identity unavailable'}
        </p>
      </div>
    </main>
  )
}

export default HomePage
