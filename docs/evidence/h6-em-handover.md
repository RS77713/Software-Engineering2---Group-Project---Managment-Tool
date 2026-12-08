# H6 handover preparation

The maintenance change lets an operator check the running source directly on Home. In H5, two built versions had identical served fingerprints, so BK needed the source registration to distinguish them. The next handover checks two observable values against independent references: the full SHA on Home against the intended tag's peeled SHA, and the complete known synthetic Bug #1 response against the pre-switch response. The expected result is two exact matches. [Post-release request](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/58) · [H5 recovery observations](H5.md#independent-recovery).

## Integrated change and checks

- H5 `v1.0.0` resolves to `4b412b36b35e28e7d37cd309573d8341ae3a9874`. Its managed server returned health HTTP 200 and release-info HTTP 404 in the Windows baseline check. The isolated store survived a clean stop with the same logical state. [H5 release](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/releases/tag/v1.0.0).
- MR's backend adds the read-only, `no-store` release-info response. Ordinary startup returns a null SHA. MK's client shows the full verified SHA or the fallback while keeping health and navigation independent. MR's peer review reran all 15 focused client tests and checked the existing Chrome evidence against both server responses. [Backend PR and review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/59#pullrequestreview-6230301470) · [Client PR and review](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/60#pullrequestreview-6235185554) · [Chrome compatibility evidence](h6-mk-home-release.md).
- EM's Windows integration check used Node 24.21.0, npm 11.19.1, SQLite 3.53.4 and a fresh synthetic store. The pinned install, native SQLite verification and build passed. The focused server check passed 1/1 and the focused client check passed 15/15. The managed server identified the tested source, ignored a claimed query SHA, returned the original health response and preserved Bug #1 with case 10, result 50 and run 40. Shutdown exited 0 and the closed logical store matched. The attached output is from the agent-executed loopback check. [Managed result](captures/em-h6-integration/managed-release.json).
- The integration check used `ca32e502788a8d0c57621f172933321f11dfbebb`. A full Git tree comparison with integrated `main` at `d98e64f1d6c21a4775ac8cb66eca5f57c63b0315` showed no differences. GitHub CI passed install, native SQLite, lint, test, build and H2 smoke at the actual merge commit. The focused Windows runs and MK's Chrome captures identify their own tested commits. [Integrated checkpoint](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/commit/d98e64f1d6c21a4775ac8cb66eca5f57c63b0315) · [Integrated CI](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/48008337008).

Focused commands from the disposable Windows integration checkout, using the repository's pinned npm version:

```powershell
node --test --test-name-pattern 'GET /api/release-info' server/test/regression.test.js
npx.cmd --yes --package npm@11.19.1 npm run test -w client -- src/App.test.jsx
```

## Ownership and scope

EM owns the handover and release coordination. MR owns backend maintenance, MK owns the Home client, and BK reviews the handover and runs the clean-checkout and disposal exercise, with MK reviewing the recorded results. The GitHub release will identify the maintenance tag and its peeled commit. GitHub repository access is public for readers. Team members use their own collaborator accounts for changes and reviews.

The supported exercise uses the pinned runtime and a named synthetic environment on loopback. Home reports the verified registration's source SHA. The managed runner also verifies the build and served content, and the released handover uses both checks. The change leaves the SQLite schema, lockfile, health envelope, Bug contracts and shutdown rules intact. Reuse the accepted H5 recovery evidence for restore. [H5 recovery](H5.md#independent-recovery) · [Clean handover and retirement steps](../h5/runbook.md#h6-maintenance-handover-and-test-target-retirement).

The handover shell snippets parsed in Git Bash. A disposable launch-entry check with a stub verified dispatch to each name and exit 66 after disabling the old entry, before a managed runner could be invoked. The independent clean run, actual listener retirement and measured comparison await the published maintenance tag. The final H6 evidence index will link their actual results.
