H4 — Feedback, State and Integration Assurance
Completion requirements
Opened: Saturday, 26 September 2026, 12:00 AM
Implement one improvement prompted by H3 feedback. Verify a state invariant, a bounded operation sequence, the real integration boundary and compatibility with earlier data.

**Maximum: 10.00 course points** (team 6.00 + individual 4.00). **Effort: 7–10 clock hours per student**, provisional for 2–4-person teams and including checks, review and documentation; optional extensions are excluded. Submit after M4, L10–L12 and W4; exact dates are unset.

### Learning outcomes and prerequisites

Implement one feedback-driven improvement, model state invariants, execute a bounded property/shared contract and verify one real boundary with old-data compatibility.

Complete M4 (L10–L12, W4) and H3 early release/feedback. Reuse its tests/environment. Stateful modules or records are valid substitutes for classes; do not rewrite into OO.

### Bounded scenario and minimum tasks

**Example only:** Users want a visible cancellation status after a lost response. The change preserves an invariant that repeated cancellation releases capacity once. A deterministic operation-sequence check explores the model; a real file/database adapter reads a synthetic fixture from the early release.

1. Select the H3 feedback item and implement a small improvement with reviewed before/after criteria. State compatibility consequences and exclusions; do not add unrelated functionality.
2. Model one stateful object/module with invariant and allowed/forbidden/repeated operation. Write a shared contract for the production implementation and an existing alternative or minimal fake, noting what the fake cannot prove. One compact model/test note is enough.
3. Execute one bounded property or sequence check with a stack-appropriate generator or deterministic enumeration. Record bounds/seeds/inputs and actual results. If a counterexample occurs, reproduce and reduce it sufficiently to explain it; if none occurs, report the bound and limits. Finding a counterexample or adding another mutation experiment is not required.
4. Exercise one real storage/service boundary with disposable synthetic fixtures and a negative/failure case. For changed data/schema, verify migration of an old fixture; if unchanged, demonstrate old-fixture compatibility and explain the no-migration decision. Reuse the same tests where they cover multiple concerns; do not invent a schema change.
5. Run regressions/CI and have non-authors review the implementation and test oracles. Pass the improved checkpoint and risks to H5; no new standalone report or release label is required here.

**Optional extensions:** A second consumer or longer sequence if needed by the actual risk. A second production implementation is not required.

### Roles and independent human review

The suggested responsibility areas are **Architect, Frontend, Backend, and Tester**. Your team may name, combine, split or rotate roles to fit its 2–4 members and its existing project; a CLI or desktop client has an equivalent client responsibility. Delivery coordination and scope decisions may be shared or assigned. Role titles are not graded, and AI occupies no human role. Architecture work models state and compatibility; client/frontend and backend work implement the feedback change; testing work checks sequences, real storage and old-fixture behaviour.

Every student must identify their own substantive contribution, review another person's important work, independently verify a relevant result and explain it. A different human checks each important artifact; an author is not its sole acceptor. For coauthored work, identify separately checked portions or arrange an outside peer/instructor check. Record actual contributions rather than commit or line counts.

### AI-assisted workflow and fallback

AI-augmented implementation is permitted throughout. **Supplied context:** feedback criteria, lifecycle rules, adapter interface and synthetic old-release fixture. **Bounded sample prompt:** “Propose tests for these invariants and repeated/forbidden transitions. Distinguish fake contract checks from real integration. Use this bounded sequence budget and preserve the stack; do not claim a counterexample unless reproduced.”

**Expected output:** state/property/contract tests and compatibility questions. **Independent checks:** inspect invariants against requirements, execute the sequence with recorded bounds, run the real adapter and compare old-data/state outcomes. **Human decision:** The responsible team members inspect the evidence, accept or revise the change within scope, and record unresolved limits. A human reviewer makes the decision; AI output is advisory.

Use any accessible IDE/terminal agent or equivalent tool without a mandatory vendor account or paid subscription. If AI is temporarily unavailable, do the same engineering task manually with equivalent critical analysis and independent review; no extra comparison or separately AI-free implementation is required. Record context/action/verification/decision, not full transcripts or secrets. Required CI uses ordinary build/test/check tools without paid model calls. AI-assisted development does not require adding an LLM feature to the product.

### Moodle submission

Submit **one link to your team's project repository** in Moodle. The repository may be public or private, but the instructor must be able to read the commit, issue, pull request, review, CI and release evidence required for this assignment. Keep a short `docs/evidence/H4.md` index or an equivalent file in that repository. It must name the assessed checkpoint revision and link the team result and each student's own contribution, substantive review, personal verification and concise explanation. All team members may submit the same repository URL; individual evidence must identify each person. No upload of a ZIP or copied repository is required. Do not put secrets or personal data in the repository or submitted link.

### Evidence to keep in the repository

Update existing project files and `docs/evidence/H4.md` or an equivalent short index in the student's own repository. Include feedback issue, change PR and substantive review URLs; early-release/baseline/current SHAs; model/contract references; generator seed or enumerated inputs and bounds; exact check commands/results; real-boundary fixture/setup/cleanup and old-data compatibility outcomes; CI URL. For each student link owned work, substantive review of another's artifact, personal verification and a concise explanation. Identify expected versus actual outcomes, environment/inputs and limitations; links resolve to the assessed SHA. Public or private repositories are acceptable when the instructor can inspect the linked evidence.

### Acceptance checklist

- [ ] One feedback item causes an observable reviewed improvement.
- [ ] State/repeated/forbidden operation and bounded property/contract checks are executed with justified oracles.
- [ ] Actual boundary and old-data compatibility are checked independently of the fake; limits are documented.
- [ ] Evidence identifies independent human checks and each student's engineering contribution; no secret or controlled fault is in an assessed release.

An unmet item leaves the assignment **incomplete — revision needed** and affects the relevant rubric criterion, not an unexplained global gate or additional penalty. Reuse valid evidence; do not double-deduct the same omission.

### Point rubric and partial credit

Score each criterion independently using the level factors below. Multiply the criterion's listed maximum by its factor; these are already course points. There is no second conversion from a 100-point scale. The team subtotal is shared for the same artifact; each student earns their own individual subtotal.

| Level | Factor | Evidence standard |
|---|---:|---|
| Demonstrated | 1.00 | Result or method is independently evidenced, reproducible and explained within its stated limits. |
| Mostly demonstrated | 0.75 | Core result is verified; a minor omission limits completeness. |
| Partly demonstrated | 0.50 | Relevant work exists, but a material check, outcome or explanation remains unverified. |
| Not demonstrated | 0.00 | Relevant evidence is absent or contradicts the claim without resolution. |

| Team criterion | Maximum points | Full-credit evidence | Assignment-specific partial credit |
|---|---:|---|---|
| State model and shared contract | 1.50 | Consistent invariant/transitions and checks against production plus alternative/fake | 0.50: model exists but repeated/forbidden case is unverified; 0.75: core contract checked with a minor stated model omission |
| Bounded property method | 1.50 | Recorded executable bound/inputs and honest counterexample or no-counterexample interpretation | 0.50: run exists but scope/seed prevents reliable interpretation; 0: an LLM prediction without execution |
| Real integration and compatibility | 2.00 | Real-boundary negative case and verified old-data migration or no-migration compatibility | 0.50: real boundary runs but old-data or failure state is unverified; 0.75: core checks pass with minor fixture cleanup documentation gap |
| Feedback improvement | 1.00 | Bounded before/after change addresses the prioritised feedback | 0.50: change works but feedback/acceptance link is weak; 0: unrelated feature presented as feedback work |

**Team maximum: 6.00.** A bounded property check can earn full credit without finding a counterexample when its inputs, result and limits are explained.

| Individual criterion | Maximum points | Full-credit evidence |
|---|---:|---|
| Substantive contribution | 1.20 | Attributable substantial engineering decision, code, test or operational artifact with rationale. |
| Collaboration and substantive review | 1.20 | Independent check of another person's important artifact against criteria, with concrete observation and disposition. |
| Verification of AI output or equivalent critical analysis | 0.80 | Independently check a proposal against requirements, code, tests or observed data; record the human decision and limits. |
| Reproduction and explanation | 0.80 | Personally reproduce a relevant result and explain what it proves and what remains unknown. |

**Individual maximum: 4.00; assignment maximum: 10.00.** A shared review URL locates evidence but does not by itself earn individual credit. Keep criterion points exact; sum all six assignments and round down the homework subtotal to two decimal places once. An unmet required acceptance item leaves this assignment incomplete until revised, while earned points remain attached to evidenced criteria; there are no hidden whole-assignment penalties. Instructor discussions add no separate oral or participation grade.

### Failure modes, completion and next handoff

Avoid treating a fake as integration, inventing migrations, or claiming exhaustive proof from a finite sequence.

H5 receives the improved usable checkpoint, regressions, compatibility decision and specific release risks.