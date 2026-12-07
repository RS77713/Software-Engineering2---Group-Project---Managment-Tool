import { pathToFileURL } from 'node:url'
import { resolve } from 'node:path'

const { assertExpectedStore, expectedStore } =
  await import(pathToFileURL(resolve(process.argv[2], 'scripts/h5/acceptance-expected-store.mjs')))
const marker = { bugId: 5, title: 'H5 fixture 00000000-0000-4000-8000-000000000000' }
const bug = {
  id: 6, title: 'H5 synthetic missing confirmation', description: 'Synthetic clock check',
  severity: 'Major', status: 'in-progress', testCaseId: 10, sourceResultId: 50,
}
const actual = expectedStore(marker, {
  ...bug, createdAt: '2026-12-06T19:58:39.746Z', updatedAt: '2026-12-06T19:58:39.753Z',
})
const expected = expectedStore(marker, {
  ...bug, createdAt: { earliest: 1796587119734, latest: 1796587119754 },
  updatedAt: { earliest: 1796587119754, latest: 1796587119757 },
})
assertExpectedStore(actual, expected, 'diagnostic sample replay')
