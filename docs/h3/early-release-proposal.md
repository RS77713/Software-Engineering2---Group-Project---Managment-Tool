# H3 early-release proposal

Prepared by EM on 2026-12-03 for MR review. **Proposed `v0.2.0`; not yet tagged or published.** The tag name was absent from the remote tag list at preparation; recheck it before use and never overwrite an existing tag.

## Version and source

Start from reviewed candidate `048ca5b318597e9863401707d67b2ce7e08a2696`, runtime-identical to assessed application `a29ee70d157e5e6da1990991663526449b9a898d`. After this readiness PR is approved/merged, use its clean merge commit only if application, dependency and workflow identity still matches the candidate and ordinary CI succeeds. Record the actual annotated tag -> resolved commit and GitHub prerelease URL; neither exists by virtue of this proposal.

Retain `part1-baseline` and H1/H2 checkpoints. The early tag includes the H2 Bug feature and H3 assurance/repairs; it is not a retag of Part I.

## Proposed release notes

- **Inherited:** Home/logo/API health, Dashboard, test case/CSV management, suites and test execution with Express/SQLite.
- **H2 increment:** explicitly report Bugs from failed results; list/detail/edit/status, source identity/retention, draft preservation and explicit recovery after uncertain POST/PUT outcomes.
- **H3 assurance:** independent Unicode/input/route-race assertions, backend branch evidence and reviewed client path map; the executed lifecycle challenge detected a forbidden transition and clean source was restored.
- **Dependencies:** compatible audited-path repair and matching Router/DOM 7.18.5 follow-up. The lockfile is authoritative; dated outcomes and residual limits are linked in the [H3 index](../evidence/H3.md).
- **Validation:** 98 client + 84 server tests in exact-source CI; separate BK Mac 56-test focused run, native/build/smoke/audits/start/stop; EM Windows fresh-install/full checks. These are distinct runs/scopes, not additive totals.
- **Use:** Node 24/npm 11.19.1, committed lockfile, non-secret explicit configuration, synthetic data and `start:isolated` on IPv4 loopback. Follow the [README](../../README.md), including the pinned `npx` prefix when global npm differs.
- **Known limits:** no authentication/public hosting acceptance, broad accessibility/cross-browser guarantee, exactly-once creation guarantee, or real historical-data migration demonstration. Drafts are memory-only; ordinary launcher/network scope differs from the supported isolated path. Audit counts are dated, not a universal security guarantee.

## Publication and feedback sequence

1. MR reviews [EM readiness](../evidence/h3-em-release-readiness.md) and the bounded issue #11 disposition. Integrate with exact-head protection; confirm clean source, unused tag and successful current CI.
2. Record the accepted boundary in issue #11. Verify actual release-time audit results and handle new material findings explicitly; keep historical reports unchanged.
3. Create the annotated early tag at the resolved reviewed commit, push it and publish the adapted notes as a GitHub **prerelease**. Do not deploy the app externally.
4. EM exercises the tagged build as the disclosed team proxy, with assistance where used. Record actual observations/feedback using the [walkthrough](proxy-walkthrough.md). No user feedback is prewritten here.
5. Prioritise one bounded feedback-driven H4 issue and update the index with tag/SHA/CI, actual proxy result and issue URL. H3 remains incomplete before this release/feedback handoff.
