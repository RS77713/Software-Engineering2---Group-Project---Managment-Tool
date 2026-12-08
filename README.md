# QA Management Tool

Part I team baseline for EM, MK, MR, and BK.

[H1 evidence index](docs/evidence/H1.md): assessed checkpoint, decisions, reviews and individual verification records.

The [H6 evidence index](docs/evidence/H6.md) links the maintenance release, verified handover and retirement, and the H1–H5 evidence.

The application provides the core workflow needed to create test cases,
organize them into suites, execute test runs, and view current quality
metrics on a dashboard.

## Baseline scope

- Home page with application logo and API health status
- Dashboard with test-case and test-run metrics
- Test case creation, editing, deletion, CSV import, and CSV export
- Test suite creation, editing, case assignment, and ordering
- Test run creation and result execution
- Express API with SQLite persistence
- Automated client and server tests

The `part1-baseline` Git tag identifies the agreed starting point for Part II.
Later features must be developed through issues, feature branches, pull
requests, reviews, and automated checks.

## Requirements

- Node.js 24
- npm 11.19.1 (also pinned in CI and `package.json`)

Use one Node version consistently when installing and running the project.
`better-sqlite3` contains a native module and must be installed for the same
Node version used to start the server. Activate npm 11.19.1 with your version
manager, or install that exact npm version explicitly. Check `node --version`
and `npm --version` before installing dependencies.

## Setup

```bash
npm ci
npm run verify:sqlite
```

To use the pinned npm without changing the machine's global npm installation:

```bash
npx --yes --package npm@11.19.1 npm ci
npx --yes --package npm@11.19.1 npm run verify:sqlite
```

Use the same `npx --yes --package npm@11.19.1 npm` prefix for the commands below
when using task-local npm. The engine check rejects unsupported install tools.

Dependency install scripts require an explicit project decision. The locked
`better-sqlite3` package includes prebuilt binaries; its unnecessary fallback
compiler script is denied. Optional `fsevents` install scripts are also denied.
New unreviewed install scripts fail installation. Do not bypass that failure
with a blanket script approval: review the dependency and run the native probe,
tests and build after any policy change. A platform without a usable prebuild
needs a separately reviewed setup rather than an automatic compiler fallback.

## Isolated local demonstration and verification

Use this supported path while the inherited dependency findings remain open:

```bash
npm run build
npm run start:isolated
```

Open `http://127.0.0.1:3001`. The launcher always binds **127.0.0.1**, creates
a new temporary SQLite database with synthetic seed data on every invocation,
and ignores inherited `DB_PATH`, `TEST_DB_PATH` and `HOST` values. Startup prints
the actual bound address/port and temporary database location as JSON. `PORT`
defaults to 3001; a separately selected free port can be supplied when needed.
Without a client build, the API is available but the demonstration UI is absent.
Stop with Ctrl+C. Data remains in the printed temporary directory for inspection;
it is not reused on the next invocation or written to the working database.

This restricts network binding; it does not add authentication, isolate the
process from other local processes, or resolve dependency advisories. Use only
synthetic data and retain the release gate below.

## H2 API/database smoke and configuration

```bash
npm run smoke:h2
```

The smoke command starts the real API on an OS-selected IPv4 loopback port and
uses its own temporary synthetic SQLite database, overriding inherited database
paths. It creates a failed execution through inherited APIs, reports a Bug, checks
rejected writes and retained source state, then closes/reopens SQLite to check
persistence. Successful output ends with `h2-smoke-passed` and exit 0. It removes
its own database files on completion. CI runs it after the existing build/tests.
It is an API/database check; browser/retry/keyboard and non-author fresh-setup
evidence remain separate H2 requirements. See the [H2 evidence index](docs/evidence/H2.md).

The existing [.env.example](.env.example) contains only non-secret `PORT` and
`DB_PATH` examples. It is not loaded automatically. For example, run the isolated
launcher with the supplied configuration explicitly:

```bash
node --env-file=.env.example scripts/start-isolated.mjs
```

`PORT` is honored; the isolated launcher still chooses a new synthetic database
and ignores inherited `DB_PATH`/`TEST_DB_PATH`. Ordinary startup can migrate a
configured earlier database from schema 0 to 1 before serving; keep verification
on isolated synthetic data. The migration/failure checks and dependency gate
remain as documented in the linked records. Use the same pinned npm prefix above
when your global npm differs.

## Ordinary development scripts

```bash
npm run dev
```

- Client: http://localhost:5173
- API: http://localhost:3001
- Health check: http://localhost:3001/api/health

The Vite development server proxies `/api/*` requests to Express.
The inherited `npm run dev` API and `npm start` entry point omit a bind host,
so they can listen on all reachable interfaces despite printing a localhost URL.
They can also open the configured/default working database. They do not provide
the isolated setup above; use `npm run start:isolated` for this baseline disposition.

## Verification

```bash
npm run lint
npm run verify:sqlite
npm test
npm run build
```

## Production build and ordinary start

```bash
npm run build
npm start
```

Express serves the production client build and API from port `3001` by
default. This ordinary start uses the inherited wildcard listener and is not
the isolated verification command.

Current dependency advisories remain unresolved; this baseline is for isolated
synthetic-data development/verification. Review
[the dated readiness record](docs/h1/readiness.md) and
[release dependency gate #11](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/11)
before shared/public deployment or release acceptance.

## Data

SQLite data is stored in `server/data.sqlite` by default. Set `DB_PATH` to
use a different location. Local database files and `.env` files are ignored
by Git and must never be committed.

## Repository workflow

1. Create a GitHub issue for the work.
2. Create a branch such as `feature/mk-task-name`.
3. Commit focused changes.
4. Push the branch and open a pull request into `main`.
5. Obtain the required reviews and passing checks before merging.
