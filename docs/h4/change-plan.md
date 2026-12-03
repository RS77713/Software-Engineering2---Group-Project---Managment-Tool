# H4 separate reproduction fields: proposed change and assurance

Owner: EM. Proposed reviewer: MR. Date: 2026-12-03. **Scope/criteria review pending; no H4 implementation or executed H4 result is claimed.**

Basis: [actual H3 team-proxy feedback](../h3/proxy-feedback.md), [issue #32][issue], [full H4 lecturer brief](lecturer-brief.md). Early release `v0.2.0` resolves to `90176e2d56567ba118fe95a877adcd0bb0705c69`; Part I remains `bc304f1d954cb1e55d5ec7cdd06e49bba455613e`. Preserve the H1 lifecycle/source contracts and H2 uncertain-write recovery.

## Before/after criteria for review

Before: `BugCreatePage` uses Steps to reproduce, Expected result and Actual result, serialized into `description`; `BugDetailPage` exposes the combined Description textarea.

| ID | Proposed expected improvement or retained behavior |
| --- | --- |
| C1 | A Bug created by the existing form with an unambiguous canonical description opens in the editor with three independently labelled fields and its existing values. Saved details present those sections separately. |
| C2 | Editing only one reproduction field and explicitly saving persists that value; the other two values, source/case/run IDs and created timestamp remain associated. Reopening/reloading the saved Bug displays all three values. |
| C3 | Each reproduction field is required in structured mode; invalid input is associated with its field, focus is useful, the draft is retained and no PUT is sent. The assembled description, including labels/separators, stays within 5,000 Unicode code points; test 5,000/5,001 independently. |
| C4 | Save pending/refresh/route changes and uncertain PUT outcomes retain the existing blocking, explicit reconciliation/adoption/overwrite behavior. Refresh must not silently overwrite an edited draft. No write on reading a Bug. |
| C5 | Existing arbitrary or ambiguous descriptions remain available exactly as saved. Never guess a split and silently discard text. An explicit legacy edit path remains; deliberate conversion to three fields must retain the original/draft until a successful explicit save. |
| C6 | Title, severity, allowed/repeated/forbidden status behavior and source retention remain compatible. Keep the existing API payload and SQLite schema for this change unless review identifies a concrete need to revise the decision. |

## Compatibility decision

Proposed **no migration**: the API and SQLite retain the existing `description` string. The UI represents canonical descriptions as three fields and sends the existing literal format:

```text
Steps: <trimmed steps>
Expected: <trimmed expected>
Actual: <trimmed actual>
```

The adapter must identify an exact, unambiguous existing format and round-trip it without content loss. A naive split at every newline/label is unsafe: reproduction values can contain newlines and label-like text. Missing/reordered/repeated section delimiters, unsupported formatting or a non-lossless round trip require the preserved legacy path. Do not silently normalize ambiguous content on opening. Encoding/decoding expectations must be literal independent fixtures, not calculated by the production parser being tested.

Include one ordinary existing canonical Bug, a multiline/Unicode Bug and raw/ambiguous descriptions in synthetic old-release compatibility fixtures. Generate them using the tagged release or its documented schema/API, record provenance and compare exact original values before/after the new editor and storage checks. Do not commit the active walkthrough database or claim a real historical production-data migration. A no-migration decision still needs executed old-fixture compatibility evidence.

Scope excludes structured database columns/new API fields, unrelated features, lifecycle changes, automatic POST/PUT retries, public deployment and a new release label. If the compatibility approach proves inadequate, revise/review this plan before expanding the data contract.

## Stateful model, shared contract and bounded check

Model one persisted Bug with editable title/description/severity/status and immutable source/case/run/created identity. For every operation:

- Allowed or same-status complete valid updates persist the requested editable values and preserve immutable identity; same status is a permitted repeat, not a no-op requirement on timestamps.
- Forbidden transitions or invalid title/description are rejected and leave the entire stored row, including timestamps, unchanged.
- Reads/refreshes do not write. Client draft recovery is checked separately; a storage fake cannot prove browser state or transport recovery.

Independently state the existing transition oracle: open -> in-progress; in-progress -> open/resolved; resolved -> in-progress/closed; closed -> open; each status may remain itself. Do not import production `NEXT_STATUS` to calculate expected results.

MR provides a small shared adapter contract, for example read/update/reset, executed against production SQLite-backed Bug functions and a minimal in-memory fake. The fake illustrates contract consistency and supports comparisons; it cannot establish SQL constraints, transactions, HTTP translation, persistence after reopen or UI behavior. Production must remain the real adapter, not a second fake described as production.

BK's proposed deterministic budget: six operations (request each of four statuses; invalid title; invalid description), all sequences of lengths 0–3 from each of four initial statuses. This is **1,036 sequences and 2,904 attempted operations per adapter**, with deterministic initial fixtures and no random seed. Use independent expected state/rejection rules and compare after every operation. Report actual bounds/inputs/results; a no-counterexample outcome covers this finite budget only. Review any budget revision explicitly; neither a counterexample nor a new mutation experiment is mandatory.

## Real integration and negative case

MR exercises actual HTTP handlers and a disposable SQLite database using the old-release synthetic fixture. Read/update/reopen must preserve identity and reproduction content. Include a rejected invalid-description or forbidden-status HTTP request and independently compare the complete before/after stored state. Preserve fixture/setup/cleanup commands and actual outcomes. Reuse existing smoke/lifecycle checks where they cover the requirement; test names alone do not prove compatibility. Keep fake, direct-domain and HTTP/storage evidence distinguishable.

## Team work and review order

| Member | Owned work | Non-author review / independent check |
| --- | --- | --- |
| EM | Feedback provenance, before/after/compatibility decisions, integration and H4 index/checkpoint/H5 handoff | MR reviews this plan. EM reviews MR's important contract/integration artifact and verifies the accepted checkpoint. |
| MK | Three-field editor/adapter, saved display, legacy path and meaningful client regressions for C1–C5 | BK reviews the implementation and UI oracles. MK reviews BK's sequence method and independently reproduces a relevant result. |
| MR | Shared production/fake state contract, old-release synthetic fixture and real-boundary negative/reopen checks | EM reviews the artifact and oracles. MR reviews EM's plan and independently checks a relevant result. |
| BK | Bounded sequence generator/independent oracle, executions and interpreted limits | MK reviews this work. BK reviews MK's implementation and independently verifies the affected behavior. |

First MR reviews the feedback record and scope/criteria. After scope acceptance, MK and MR can work independently on feature and contract/boundary branches; BK builds the bounded sequence checks against the agreed adapter. Integrate approved heads and execute relevant regressions/CI once on the combined checkpoint. Record actual authorship, each member's substantive review, personal verification and concise explanation in `docs/evidence/H4.md` when results exist. Do not substitute commit counts or invented personal actions for those records.

H4 remains pending implementation/verification/review. H5 receives the improved assessed SHA, regression/compatibility results and actual residual risks. Course prerequisite completion and Moodle submission are outside this repository's current evidence.

[issue]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32
