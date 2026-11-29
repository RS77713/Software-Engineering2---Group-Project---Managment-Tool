# Lecturer H3 brief — reviewer copy

Supplied by the team on 2026-11-28 from the course assignment page. The assignment text below is retained in full; account details, navigation and submission-editor controls are omitted. This is a reference copy, not an instructor assessment of the project. The original local capture had SHA-256 3D8936D7958C0E0C4FB57EE89E94F24B06617CAB446F1D087A9699465A45E7B1.

---

H3 — Verified Early Release
Completion requirements
Opened: Saturday, 26 September 2026, 12:00 AM
Test the H2 increment against requirement-derived expectations, examine structural gaps and test sensitivity, then publish a traceable early release and record feedback.

**Maximum: 10.00 course points** (team 6.00 + individual 4.00). **Effort: 7–10 clock hours per student**, provisional for 2–4-person teams and including checks, review and documentation; optional extensions are excluded. Submit after M3, L7–L9 and W3; exact dates are unset.

### Learning outcomes and prerequisites

Derive functional tests from requirements, use structural evidence to diagnose gaps, interpret test sensitivity and release the early increment with actionable user feedback.

Complete M3 (L7–L9, W3) and H2 usable increment. Retain H1 criteria and baseline; do not change the oracle merely to fit current output.

### Bounded scenario and minimum tasks

**Example only:** Cancellation cases cover owner/non-owner and confirmed/cancelled states. A disposable mutation removes the state guard. Whether it is killed immediately or survives, the team records what ran and why; the released early version contains no seeded fault.

1. Select representative success/error cases for the feature using equivalence classes, a relevant boundary and a small decision table where useful. Link tests to criteria and write independent expected outcomes; reuse the smoke tests rather than creating a parallel report.
2. Add focused unit/functional checks and inspect changed-code branch coverage or a reviewed path map when tooling is unavailable. Diagnose any mismatch and retain a regression where needed. Explain an untested path; no universal coverage target or mandatory new defect applies.
3. Run one bounded test-sensitivity check. A controlled mutation in a disposable branch/environment is an option; an existing reproducible fail/pass regression is a stack-appropriate equivalent if it genuinely challenges the oracle. Record actual outcome and limits. A mutation need not survive; no duplicate experiment is required if the existing regression supplies the evidence. Ensure no seed is in the release.
4. Run the reviewed suite/CI and tag a usable early release (for example v0.2). Notes distinguish inherited and new behaviour, reproducible use and known risks. A user representative or disclosed peer/instructor proxy exercises it; record feedback and prioritise one bounded H4 change. The early release must include the H2 feature, not simply retag Part I.

**Optional extensions:** Another boundary/property only if risk justifies it. More mutants, higher coverage or a larger feature are not grading targets.

### Roles and independent human review

The suggested responsibility areas are **Architect, Frontend, Backend, and Tester**. Your team may name, combine, split or rotate roles to fit its 2–4 members and its existing project; a CLI or desktop client has an equivalent client responsibility. Delivery coordination and scope decisions may be shared or assigned. Role titles are not graded, and AI occupies no human role. Architecture work relates requirements to boundaries; client/frontend and backend work maintain the feature and release path; testing work develops independent oracles and interprets executed sensitivity evidence.

Every student must identify their own substantive contribution, review another person's important work, independently verify a relevant result and explain it. A different human checks each important artifact; an author is not its sole acceptor. For coauthored work, identify separately checked portions or arrange an outside peer/instructor check. Record actual contributions rather than commit or line counts.

### AI-assisted workflow and fallback

AI-augmented implementation is permitted throughout. **Supplied context:** feature criteria, test cases, affected code and permitted disposable test scope. **Bounded sample prompt:** “Propose missing boundary/error checks without changing these criteria. Explain what observation could falsify your expected result. Keep any seeded fault in the specified disposable environment and report the actual test result, not a predicted success.”

**Expected output:** focused tests and a sensitivity hypothesis, not guaranteed defect discovery. **Independent checks:** derive the oracle from criteria, run checks/CI, inspect the sensitivity result and verify that the release SHA is clean of seeded faults. **Human decision:** The responsible team members inspect the evidence, accept or revise the change within scope, and record unresolved limits. A human reviewer makes the decision; AI output is advisory.

Use any accessible IDE/terminal agent or equivalent tool without a mandatory vendor account or paid subscription. If AI is temporarily unavailable, do the same engineering task manually with equivalent critical analysis and independent review; no extra comparison or separately AI-free implementation is required. Record context/action/verification/decision, not full transcripts or secrets. Required CI uses ordinary build/test/check tools without paid model calls. AI-assisted development does not require adding an LLM feature to the product.

### Moodle submission

Submit **one link to your team's project repository** in Moodle. The repository may be public or private, but the instructor must be able to read the commit, issue, pull request, review, CI and release evidence required for this assignment. Keep a short `docs/evidence/H3.md` index or an equivalent file in that repository. It must name the assessed checkpoint revision and link the team result and each student's own contribution, substantive review, personal verification and concise explanation. All team members may submit the same repository URL; individual evidence must identify each person. No upload of a ZIP or copied repository is required. Do not put secrets or personal data in the repository or submitted link.

### Evidence to keep in the repository

Update existing project files and `docs/evidence/H3.md` or an equivalent short index in the student's own repository. Include baseline/early release tag and resolved SHA; test/requirement issue and PR/review URLs; runner and structural report/path-map commands/results; sensitivity input/branch or regression SHAs and actual results; clean release/CI URL; user/proxy acceptance and H4 feedback issue URL. For each student link owned work, substantive review of another's artifact, personal verification and a concise explanation. Identify expected versus actual outcomes, environment/inputs and limitations; links resolve to the assessed SHA. Public or private repositories are acceptable when the instructor can inspect the linked evidence.

### Acceptance checklist

- [ ] Functional and structural evidence addresses representative success/error paths with independent oracles.
- [ ] One actual sensitivity check is interpreted honestly; seeds do not enter the release.
- [ ] A usable early release is reproducible and user/proxy feedback produces a bounded H4 change.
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
| Functional test design | 2.00 | Criteria-derived cases/oracles and executable success/error checks | 0.50: happy path verified but a material boundary/error class omitted; 0.75: representative classes checked with a minor traceability omission |
| Structural reasoning | 1.50 | Branch/path evidence identifies the checked and unverified parts of changed code | 0.50: report exists without explaining a material gap; 0.75: sound interpretation with a small missing path rationale |
| Sensitivity method | 1.00 | Executed bounded challenge and justified interpretation regardless of killed/surviving result | 0.50: experiment ran but the outcome is not explained against its oracle; 0: unexecuted agent prediction |
| Early release and feedback | 1.50 | New usable release, reproducible checks and recorded feedback tied to next change | 0.50: release runs but feedback or traceable next decision is missing; 0.75: both exist with a minor release-note omission |

**Team maximum: 6.00.** A killed mutation can demonstrate test sensitivity. No surviving mutation, universal coverage percentage or new defect is required.

| Individual criterion | Maximum points | Full-credit evidence |
|---|---:|---|
| Substantive contribution | 1.20 | Attributable substantial engineering decision, code, test or operational artifact with rationale. |
| Collaboration and substantive review | 1.20 | Independent check of another person's important artifact against criteria, with concrete observation and disposition. |
| Verification of AI output or equivalent critical analysis | 0.80 | Independently check a proposal against requirements, code, tests or observed data; record the human decision and limits. |
| Reproduction and explanation | 0.80 | Personally reproduce a relevant result and explain what it proves and what remains unknown. |

**Individual maximum: 4.00; assignment maximum: 10.00.** A shared review URL locates evidence but does not by itself earn individual credit. Keep criterion points exact; sum all six assignments and round down the homework subtotal to two decimal places once. An unmet required acceptance item leaves this assignment incomplete until revised, while earned points remain attached to evidenced criteria; there are no hidden whole-assignment penalties. Instructor discussions add no separate oral or participation grade.

### Failure modes, completion and next handoff

Avoid green-test criteria drift, mandatory mutant survival or presenting the absence of detected defects as proof of correctness.

H4 receives the early tag, tests and one prioritised feedback item; this is the start of the improvement cycle.
