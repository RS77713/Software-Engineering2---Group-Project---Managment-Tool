# H3 tagged-version proxy walkthrough

**Participant:** EM, disclosed member of the delivery team rather than an outside user; selected on 2026-12-03. **Current status:** a guided tagged-version exercise and actual feedback are recorded in [proxy-feedback.md](proxy-feedback.md). The table below is the original procedure, not a claim that every planned assertion was independently established; the actual record identifies observed results and limits.

Use the exact tagged checkout, README Node 24/npm 11.19.1 setup and one running `start:isolated` session. Use only its synthetic records and printed loopback address. Each new isolated launch creates a different database, so keep the same session through these steps. No ordinary wildcard listener or working database is needed.

| Task | Expected observation to compare with the actual result |
| --- | --- |
| Open Home and a seeded Test Run | Page loads and API health works; choose an actual failed result and record its shown identity. |
| Open Create Bug; enter synthetic reproduction details but leave title blank and submit | Field error is visible/associated, useful focus and retained draft; no saved Bug merely from opening or invalid submission. |
| Complete title/severity and explicitly submit once | Saved confirmation/detail appears; selected execution source remains identifiable. |
| Find/read the Bug and make one allowed status/edit change | Updated values are shown; source identity remains associated. |
| Return to source/list and reload saved detail in the same running session | Saved record remains readable; distinguish current source state from the failed-at-report origin. |

Record what actually happened, including failure. This is one bounded proxy exercise, not broad browser/accessibility/security coverage or migration proof. Existing automated uncertainty/persistence tests remain separate evidence.

Ask for the participant's own feedback: what was clear, what caused difficulty and what one small improvement they prioritise. Capture their actual response and the team's acceptance/revision decision; do not substitute predicted feedback. Preserve a selected synthetic screenshot if useful for a visual finding; a concise dated observation can otherwise suffice. Screenshots are not mandatory for every task.

The actual separate-field editing feedback is selected in [H4 issue #32](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32), with proposed before/after expectations in [the H4 plan](../h4/change-plan.md). H4 implementation remains pending.
