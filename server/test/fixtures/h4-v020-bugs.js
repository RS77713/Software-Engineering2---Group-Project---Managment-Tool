export const releaseCommit = '90176e2d56567ba118fe95a877adcd0bb0705c69'

const createdAt = '2026-12-03T12:00:00.000Z'
const original = { severity: 'Major', status: 'open', createdAt, updatedAt: createdAt }

export const sourceLinkedBug = {
  ...original,
  id: 1,
  title: 'Synthetic linked defect',
  description: 'Steps: Open the synthetic screen\nExpected: The form is visible\nActual: The form is absent',
  testCaseId: 10,
  sourceResultId: 50,
  sourceRunId: 40,
}

export const standaloneBug = {
  ...original,
  id: 2,
  title: 'Multiline Unicode reproduction',
  description: 'Steps: Open 🧪\nPress Résumé\nExpected: Café is shown\nActual: Café is hidden',
  testCaseId: 20,
  sourceResultId: null,
  sourceRunId: null,
}

export const releaseBugs = [
  sourceLinkedBug,
  standaloneBug,
  {
    ...original,
    id: 3,
    title: 'Raw legacy note',
    description: 'Imported QA note.\n  Keep these  spaces and the café text.\nUse the raw editor.',
    testCaseId: null,
    sourceResultId: null,
    sourceRunId: null,
  },
  {
    ...original,
    id: 4,
    title: 'Ambiguous legacy reproduction',
    description: 'Steps: Open the page\nExpected: Example\nExpected: Show the form\nActual: No form',
    testCaseId: null,
    sourceResultId: null,
    sourceRunId: null,
  },
]

export function completeBugUpdate(bug, changes = {}) {
  const { title, description, severity, status, testCaseId } = bug
  return { title, description, severity, status, testCaseId, ...changes }
}
