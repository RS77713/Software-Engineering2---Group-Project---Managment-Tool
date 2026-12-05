// Existing wire format: enumerate every lossless interpretation, never guess a split.
export const encodeDescription = (d) => `Steps: ${d.steps.trim()}\nExpected: ${d.expected.trim()}\nActual: ${d.actual.trim()}`
export function decodeDescription(text) {
  if (!text.startsWith('Steps: ')) return null
  // Repeated section delimiter lines are unsupported even if only one split
  // happens to trim losslessly; retain those descriptions as raw text.
  if ([...text.matchAll(/(?:^|\n)Steps: /g)].length !== 1 ||
      [...text.matchAll(/\nExpected: /g)].length !== 1 ||
      [...text.matchAll(/\nActual: /g)].length !== 1) return null
  const matches = []
  for (const expected of text.matchAll(/\nExpected: /g)) {
    for (const actual of text.matchAll(/\nActual: /g)) {
      if (actual.index <= expected.index) continue
      const fields = {
        steps: text.slice(7, expected.index),
        expected: text.slice(expected.index + 11, actual.index),
        actual: text.slice(actual.index + 9),
      }
      if (Object.values(fields).every((s) => s.trim()) && encodeDescription(fields) === text) matches.push(fields)
      if (matches.length > 1) return null
    }
  }
  return matches.length === 1 ? matches[0] : null
}
export function editorDraft(bug) {
  const fields = decodeDescription(bug.description)
  return { ...bug, ...(fields || { steps: '', expected: '', actual: '' }), structured: !!fields, originalDescription: fields ? null : bug.description }
}
export function structuredError(draft) {
  const decoded = decodeDescription(encodeDescription(draft))
  const guidance = draft.originalDescription !== null ? 'Revise label-like lines or return to Description.' : 'Revise label-like lines.'
  return !decoded || ['steps', 'expected', 'actual'].some((key) => decoded[key] !== draft[key].trim())
    ? { steps: `These details cannot be uniquely reopened as three fields. ${guidance}` } : {}
}
