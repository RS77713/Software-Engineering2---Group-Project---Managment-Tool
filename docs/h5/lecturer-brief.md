H5 — Operational Release and Recovery
Completion requirements
Opened: Saturday, 26 September 2026, 12:00 AM
Prepare an operational release of the improved project. Demonstrate acceptance and a relevant trust boundary, then independently execute application rollback and data restoration in an isolated environment.

**Maximum: 12.00 course points** (team 7.20 + individual 4.80). **Effort: 9–13 clock hours per student**, provisional for 2–4-person teams and including checks, review and documentation; optional extensions are excluded. Submit after M5, L13–L15 and W5; exact dates are unset.

### Learning outcomes and prerequisites

Assess one acceptance/security boundary, release the improved system with bounded operational evidence and independently execute both rollback and data restoration.

Complete M5 (L13–L15, W5) and H4 improved checkpoint. Reuse H2 environment, H3 acceptance/test evidence and H4 fixtures; no production cloud or extensive new test programme is required.

### Bounded scenario and minimum tasks

**Example only:** The cancellation feature allows the owner and denies a changed user identifier. A small stated workload yields an observed response/success measure. The team runs a compatible previous artifact, then separately restores a synthetic booking backup into a fresh store and verifies records and feature behaviour.

1. Reuse/extend one retained executable acceptance journey. Run one short focused exploration of a relevant risk, recording observations even if no bug is found. Add a concise trust-boundary note and one allowed/denied or untrusted-input check; projects without accounts can use a path/input boundary. Inspect relevant changed dependencies/configuration with an available check or documented manual analysis. Fix verified in-scope findings with regression, or record effective control and limits if none is found. Do not seed a vulnerability merely to satisfy a quota.
2. Package/tag an operational release (for example v1.0) with resolved SHA, dependency/configuration identity, linked ordinary CI checks, use/runbook steps and known risks. Select one justified scenario-specific operational objective/indicator and record its setup/actual observation. Reuse the H3 failing-check evidence to explain the release gate rather than mandating another bad-PR experiment. Have another human review readiness.
3. In a named isolated test environment, execute rollback to a retained compatible artifact. Check version identity and smoke/acceptance behaviour, then return to the operational version. State schema/configuration compatibility; when needed use a retained compatible test store rather than claiming code rollback fixes data.
4. Separately create a synthetic data manifest and backup, restore into a fresh isolated target and compare expected records/invariants plus one application operation. Retain the original safe copy. File-based projects can use their actual files/configuration; a database migration is not mandatory. A backup file alone is not proof of restoration.
5. Consolidate these checks in a short runbook and evidence index. A non-author executes the recovery steps. Capture one observed issue/limitation and its response in the same record; no separate load study or full incident postmortem is required. Identify a small prospective maintenance need for H6, which will open a new request against the released version.

**Optional extensions:** A second load shape or threat case, only if the minimum is complete. No broad penetration testing, elaborate observability system or production deployment is required.

### Roles and independent human review

The suggested responsibility areas are **Architect, Frontend, Backend, and Tester**. Your team may name, combine, split or rotate roles to fit its 2–4 members and its existing project; a CLI or desktop client has an equivalent client responsibility. Delivery coordination and scope decisions may be shared or assigned. Role titles are not graded, and AI occupies no human role. Architecture work examines trust and compatibility; client/frontend and backend work package and operate the release; testing work checks acceptance, rollback and fresh-target restore.

Every student must identify their own substantive contribution, review another person's important work, independently verify a relevant result and explain it. A different human checks each important artifact; an author is not its sole acceptor. For coauthored work, identify separately checked portions or arrange an outside peer/instructor check. Record actual contributions rather than commit or line counts.

### AI-assisted workflow and fallback

AI-augmented implementation is permitted throughout. **Supplied context:** sanitised runbook, released artifact IDs, synthetic data manifest, acceptance rule and observations. **Bounded sample prompt:** “Review these release and recovery steps for missing compatibility or data checks. Propose only minimal corrections and explain the evidence needed. Do not execute destructive actions, change the objective to fit results or claim restored data from backup existence.”

**Expected output:** a small runbook/check diff and explicit unverified assumptions. **Independent checks:** execute allowed/denied and retained acceptance checks, inspect actual operational observations, then separately run compatible rollback and fresh-target restore with data/application validation. **Human decision:** The responsible team members inspect the evidence, accept or revise the change within scope, and record unresolved limits. A human reviewer makes the decision; AI output is advisory.

Use any accessible IDE/terminal agent or equivalent tool without a mandatory vendor account or paid subscription. If AI is temporarily unavailable, do the same engineering task manually with equivalent critical analysis and independent review; no extra comparison or separately AI-free implementation is required. Record context/action/verification/decision, not full transcripts or secrets. Required CI uses ordinary build/test/check tools without paid model calls. AI-assisted development does not require adding an LLM feature to the product.

### Moodle submission

Submit **one link to your team's project repository** in Moodle. The repository may be public or private, but the instructor must be able to read the commit, issue, pull request, review, CI and release evidence required for this assignment. Keep a short `docs/evidence/H5.md` index or an equivalent file in that repository. It must name the assessed checkpoint revision and link the team result and each student's own contribution, substantive review, personal verification and concise explanation. All team members may submit the same repository URL; individual evidence must identify each person. No upload of a ZIP or copied repository is required. Do not put secrets or personal data in the repository or submitted link.

### Evidence to keep in the repository

Update existing project files and `docs/evidence/H5.md` or an equivalent short index in the student's own repository. Include operational release URL/tag/resolved SHA and baseline/early-version references; issue/PR/review and CI URLs; acceptance/exploration/trust-boundary results; exact observed scenario/objective/units; rollback from/to IDs, commands and smoke results; backup manifest/ID, fresh restore target, record comparison and operation result; non-author runbook execution. For each student link owned work, substantive review of another's artifact, personal verification and a concise explanation. Identify expected versus actual outcomes, environment/inputs and limitations; links resolve to the assessed SHA. Public or private repositories are acceptable when the instructor can inspect the linked evidence.

### Acceptance checklist

- [ ] Retained acceptance plus a relevant security rule are verified; exploration/findings and limits are reported honestly.
- [ ] Operational release is reproducible and linked to CI, a justified bounded observation and reviewed readiness.
- [ ] Compatible rollback is executed and checked, followed by return to the operational release.
- [ ] Separate backup restoration into a fresh target verifies data and application behaviour; originals/history remain safe.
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
| Acceptance and security | 1.80 | One real acceptance path, focused exploration and checked trust-boundary rule with honest limits | 0.50: journey works but the allowed/denied rule or exploration is unverified; 0.75: core checks are sound with a minor risk-note omission |
| Operational release | 1.80 | Traceable runnable artifact, CI/runbook and justified observed indicator support readiness | 0.50: release runs but observation or configuration identity is missing; 0.75: main evidence works with a minor operating-note omission |
| Rollback | 1.80 | Independent execution, compatibility/version check, post-rollback smoke and return to operational version | 0.50: command executes but version/behaviour is unverified; 0.75: verified rollback with a minor return-step documentation gap; 0: plan only |
| Backup restoration | 1.80 | Fresh-target restore validates expected data/invariants and an application operation | 0.50: restore executes but records/behaviour are unverified; 0.75: data and operation verified with a minor manifest omission; 0: backup file or plan only, no demonstrated restore |

**Team maximum: 7.20.** Exploration need not discover a bug, and the trust-boundary review need not discover a vulnerability. Executed rollback and fresh-target restore are separate criteria.

| Individual criterion | Maximum points | Full-credit evidence |
|---|---:|---|
| Substantive contribution | 1.44 | Attributable substantial engineering decision, code, test or operational artifact with rationale. |
| Collaboration and substantive review | 1.44 | Independent check of another person's important artifact against criteria, with concrete observation and disposition. |
| Verification of AI output or equivalent critical analysis | 0.96 | Independently check a proposal against requirements, code, tests or observed data; record the human decision and limits. |
| Reproduction and explanation | 0.96 | Personally reproduce a relevant result and explain what it proves and what remains unknown. |

**Individual maximum: 4.80; assignment maximum: 12.00.** A shared review URL locates evidence but does not by itself earn individual credit. Keep criterion points exact; sum all six assignments and round down the homework subtotal to two decimal places once. An unmet required acceptance item leaves this assignment incomplete until revised, while earned points remain attached to evidenced criteria; there are no hidden whole-assignment penalties. Instructor discussions add no separate oral or participation grade.

### Failure modes, completion and next handoff

A complete rollback and absent restore earns 1.80 for rollback and 0 for restoration, not zero for the entire assignment. Do not mistake scanner signals for verified vulnerabilities or a backup for recovered data.

H6 reuses the operational release, runbook, recovery evidence and maintenance need; these activities are not deferred until the last assignment.
