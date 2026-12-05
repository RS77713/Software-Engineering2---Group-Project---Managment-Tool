# H4 separate reproduction fields: accepted change and assurance plan

Owner: EM. Reviewer: MR. Prepared: 2026-12-03; accepted: 2026-12-05. **Scope/criteria accepted in [MR review 6201375765](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/33#pullrequestreview-6201375765) at `28d02248a0dfce0ec9dc48a8c0def7f8125c89fb`; no H4 implementation or executed H4 result is claimed.**

Revised on 2026-12-05 after [MR review 6175570623](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/33#pullrequestreview-6175570623): specify ambiguous structured-write rejection and distinguish source-linked from standalone case-link semantics. MR approved the corrections and resolved both threads; PR #33 merged at `14d1998555be8897116ed094bd14fee8c4fcbfd3`. The substantive criteria below are unchanged by this status update.

Basis: [actual H3 team-proxy feedback](../h3/proxy-feedback.md), [issue #32][issue], [full H4 lecturer brief](lecturer-brief.md). Early release `v0.2.0` resolves to `90176e2d56567ba118fe95a877adcd0bb0705c69`; Part I remains `bc304f1d954cb1e55d5ec7cdd06e49bba455613e`. Preserve the H1 lifecycle/source contracts and H2 uncertain-write recovery.

## Before/after criteria for review

Before: `BugCreatePage` uses Steps to reproduce, Expected result and Actual result, serialized into `description`; `BugDetailPage` exposes the combined Description textarea.

| ID | Proposed expected improvement or retained behavior |
| --- | --- |
| C1 | A Bug created by the existing form with an unambiguous canonical description opens in the editor with three independently labelled fields and its existing values. Saved details present those sections separately. |
| C2 | Editing only one reproduction field and explicitly saving a valid, uniquely round-trippable structured draft persists that value; the other two values and id/source/run/created identity remain associated. The editor sends the current `testCaseId`, preserving its existing link; source-linked case immutability and standalone API link semantics follow C6. Reopening/reloading the saved Bug displays the same three trimmed values. |
| C3 | Each reproduction field is required in structured mode; invalid input is associated with its field, focus is useful, the draft is retained and no PUT is sent. The assembled description, including labels/separators, stays within 5,000 Unicode code points; test 5,000/5,001 independently. Before a structured save or deliberate conversion, require decoding the assembled string to yield exactly one interpretation equal to the three trimmed inputs. If ambiguous or non-round-trippable, show an associated field error with useful focus, retain all draft values and any original legacy text, and send zero PUTs. |
| C4 | Save pending/refresh/route changes and uncertain PUT outcomes retain the existing blocking, explicit reconciliation/adoption/overwrite behavior. Refresh must not silently overwrite an edited draft. No write on reading a Bug. |
| C5 | Existing arbitrary or ambiguous descriptions remain available exactly as saved. Never guess a split and silently discard text. An explicit legacy edit path remains; deliberate conversion to three fields must retain the original/draft until a successful explicit save. |
| C6 | Title, severity, allowed/repeated/forbidden status behavior and source retention remain compatible. For a source-linked Bug, complete PUT includes the existing source-derived `testCaseId`; omission, null or another case is rejected for the non-null linked fixture. For a standalone Bug, a valid existing case may replace the link; omission or null clears it. Do not make standalone case links immutable. Keep the existing API payload and SQLite schema for this change unless review identifies a concrete need to revise the decision. |

## Compatibility decision

Proposed **no migration**: the API and SQLite retain the existing `description` string. The UI represents canonical descriptions as three fields and sends the existing literal format:

```text
Steps: <trimmed steps>
Expected: <trimmed expected>
Actual: <trimmed actual>
```

The adapter must identify an exact, unambiguous existing format and round-trip it without content loss. A naive split at every newline/label is unsafe: reproduction values can contain newlines and label-like text. Missing/reordered/repeated section delimiters, unsupported formatting or a non-lossless round trip require the preserved legacy path. Do not silently normalize ambiguous content on opening. Encoding/decoding expectations must be literal independent fixtures, not calculated by the production parser being tested.

Apply the same uniqueness and exact trimmed-value round-trip requirement **before every structured edit save and deliberate conversion**, not only when reading. A draft can meet required-field/length limits and still be ambiguous. Reject that structured submission locally with the C3 field error, retained draft/original and zero PUTs. The user can revise the field or return to the preserved legacy path; never silently save structured input that will reopen as raw Description. Existing creation behavior remains outside this editor change; any ambiguous existing description uses the safe legacy path.

Include MR's independent collision fixture. These two input triples have identical serialized text:

- A: Steps=`Open the page`; Expected=`Example\nExpected: Show the form`; Actual=`No form`.
- B: Steps=`Open the page\nExpected: Example`; Expected=`Show the form`; Actual=`No form`.

Here `\n` means one LF; the literal assembled text is:

```text
Steps: Open the page
Expected: Example
Expected: Show the form
Actual: No form
```

For both triples, a structured Save/conversion must show a field error, retain the exact entered values/original, and issue no PUT, even below 5,000 code points. Reading this already-saved string must preserve the whole original in the legacy path. Also retain a positive multiline/Unicode fixture without ambiguous delimiter lines, which must save/reopen with its three intended values. The test oracle uses these literal inputs/expected outcomes, not the production parser's result as its own expected value.

Include one ordinary existing canonical Bug, a multiline/Unicode Bug and raw/ambiguous descriptions in synthetic old-release compatibility fixtures. Generate them using the tagged release or its documented schema/API, record provenance and compare exact original values before/after the new editor and storage checks. Do not commit the active walkthrough database or claim a real historical production-data migration. A no-migration decision still needs executed old-fixture compatibility evidence.

Scope excludes structured database columns/new API fields, unrelated features, lifecycle changes, automatic POST/PUT retries, public deployment and a new release label. If the compatibility approach proves inadequate, revise/review this plan before expanding the data contract.

## Stateful model, shared contract and bounded check

Use a **source-linked fixture `SL`** for the shared state model and the finite sequence budget: a Bug linked to source result `50`, test case `10`, run `40`, with a recorded Bug ID and created timestamp. These are disposable synthetic fixture identities, consistent with the existing backend test setup; no live walkthrough database is used. Each of the four initial statuses is established by fixture setup or valid transitions and recorded, rather than pretending all can be created directly by POST.

Every modeled update is a complete editable-field replacement, for example:

```json
{
  "title": "Defect",
  "description": "Steps: Open the page\nExpected: Show the form\nActual: No form",
  "severity": "Major",
  "status": "in-progress",
  "testCaseId": 10
}
```

Status operations replace only `status` in that complete payload; invalid-title/description operations replace that one field with invalid input while retaining the other required fields/current status and `testCaseId: 10`. Omit read-only/create-only source fields. Model editable title/description/severity/status and immutable Bug ID/source result/run/created identity; **case `10` is additionally immutable because this fixture has a source**. For every operation:

- Allowed or same-status complete valid updates persist the requested editable values and preserve immutable identity; same status is a permitted repeat, not a no-op requirement on timestamps.
- Forbidden transitions or invalid title/description are rejected and leave the entire stored row, including timestamps, unchanged.
- Reads/refreshes do not write. Client draft recovery is checked separately; a storage fake cannot prove browser state or transport recovery.

Supplement the shared contract/real-boundary checks with the existing case-link rules: for `SL`, omitted/null/different valid case produces 409 with the complete stored row unchanged (malformed types remain 400). Separately use standalone fixture `ST` with `sourceResultId: null`/`sourceRunId: null`: a complete PUT may change its case to another existing valid case, and omitted/null `testCaseId` clears it. The editor continues to send the current case when it intends to retain that link. These compatibility cases are supplementary, **outside** the six-operation source-linked sequence count, and must be reported separately. Do not apply `SL`'s immutable-case oracle to `ST`.

Independently state the existing transition oracle: open -> in-progress; in-progress -> open/resolved; resolved -> in-progress/closed; closed -> open; each status may remain itself. Do not import production `NEXT_STATUS` to calculate expected results.

MR provides a small shared adapter contract, for example read/update/reset, executed against production SQLite-backed Bug functions and a minimal in-memory fake. The fake illustrates contract consistency and supports comparisons; it cannot establish SQL constraints, transactions, HTTP translation, persistence after reopen or UI behavior. Production must remain the real adapter, not a second fake described as production.

BK's proposed deterministic budget: six operations (request each of four statuses; invalid title; invalid description), all sequences of lengths 0–3 from each of four initial statuses. This is **1,036 sequences and 2,904 attempted operations per adapter**, with deterministic initial fixtures and no random seed. Use independent expected state/rejection rules and compare after every operation. Report actual bounds/inputs/results; a no-counterexample outcome covers this finite budget only. Review any budget revision explicitly; neither a counterexample nor a new mutation experiment is mandatory.

## Real integration and negative case

MR exercises actual HTTP handlers and a disposable SQLite database using the old-release synthetic fixture. Read/update/reopen must preserve immutable identity and reproduction content; linked/standalone case behavior follows the explicit `SL`/`ST` rules above. Include a rejected invalid-description or forbidden-status HTTP request and independently compare the complete before/after stored state. Preserve fixture/setup/cleanup commands and actual outcomes. Reuse existing smoke/lifecycle checks where they cover the requirement; test names alone do not prove compatibility. Keep fake, direct-domain and HTTP/storage evidence distinguishable.

## Team work and review order

| Member | Owned work | Non-author review / independent check |
| --- | --- | --- |
| EM | Feedback provenance, before/after/compatibility decisions, integration and H4 index/checkpoint/H5 handoff | MR reviews this plan. EM reviews MR's important contract/integration artifact and verifies the accepted checkpoint. |
| MK | Three-field editor/adapter, saved display, legacy path and meaningful client regressions for C1–C5 | BK reviews the implementation and UI oracles. MK reviews BK's sequence method and independently reproduces a relevant result. |
| MR | Shared production/fake state contract, old-release synthetic fixture and real-boundary negative/reopen checks | EM reviews the artifact and oracles. MR reviews EM's plan and independently checks a relevant result. |
| BK | Bounded sequence generator/independent oracle, executions and interpreted limits | MK reviews this work. BK reviews MK's implementation and independently verifies the affected behavior. |

MR has accepted the feedback record and corrected scope/criteria. Next MK and MR can work independently on feature and contract/boundary branches; BK builds the bounded sequence checks against the agreed adapter. Integrate approved heads and execute relevant regressions/CI once on the combined checkpoint. Record actual authorship, each member's substantive review, personal verification and concise explanation in `docs/evidence/H4.md` when results exist. Do not substitute commit counts or invented personal actions for those records.

H4 remains pending implementation/verification/review. H5 receives the improved assessed SHA, regression/compatibility results and actual residual risks. Course prerequisite completion and Moodle submission are outside this repository's current evidence.

[issue]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32
