# H3 lifecycle sensitivity experiment — BK

Date: 2026-11-29. Status: experiment completed; MK review requested with the PR.

## Tested candidate and environment

- Clean application SHA: `d984621f45abb4c9080e15501aff52250801c687` (`main` at test time).
- Approved plan: [`docs/h3/verification-plan.md`](../h3/verification-plan.md), lifecycle sensitivity section.
- Environment: macOS 27.0.1, Darwin 27.0.0 arm64; Node `v24.20.0`; npm `11.19.1` (invoked through the cached npm CLI). Test database was the test's temporary SQLite file under the OS temporary directory; test cleanup removes it.
- Install: `node /Users/boriskuvshinnikov/.npm/_npx/ae109337638209d1/node_modules/npm/bin/npm-cli.js ci` — exit 0. Output: 202 packages added; no warning or vulnerability summary appeared in the captured output. See [environment](captures/bk-h3-sensitivity-2026-11-29/environment.txt) and [install log](captures/bk-h3-sensitivity-2026-11-29/npm-ci.txt).

## Identical focused command and outcomes

```sh
node --test --test-name-pattern '^every lifecycle edge validates the stored state and failed edits preserve all fields and timestamps$' server/test/bugs.test.js
```

| Run | Expected from the independent oracle | Actual |
| --- | --- | --- |
| Clean source before mutation | All lifecycle rows pass; `open → closed` returns 409 and rejected writes preserve the full stored row/timestamps. | 1 test passed, 0 failed, exit 0. [Output](captures/bk-h3-sensitivity-2026-11-29/clean-before.txt) |
| Temporary `open → closed` allowance in `server/bugs.js` | The unchanged oracle should reject the newly permitted edge with 409; no fields or timestamps should change. | Test failed at the expected forbidden-edge status check: actual HTTP 200, expected 409 (`server/test/bugs.test.js:206`, via `failure()` at line 52); 0 passed, 1 failed, exit 1. This is a domain assertion failure, not an install/setup failure. [Output](captures/bk-h3-sensitivity-2026-11-29/mutated.txt) |
| Source restored | Same clean expected result as the first run. | 1 test passed, 0 failed, exit 0. [Output](captures/bk-h3-sensitivity-2026-11-29/clean-after.txt) |

The test's expected transition table is declared in the test itself and does not import `NEXT_STATUS` from production. Its forbidden-edge branch checks the 409 response and then compares the complete fetched Bug to the pre-write value, including timestamps. In the mutated run, the 200-versus-409 assertion fires first, so the later no-change comparison is not reached; this experiment demonstrates detection of the status-contract violation and does not claim a separate post-acceptance database snapshot.

The initial run in the restricted sandbox did not reach an assertion or test report. It was repeated with loopback access because this test starts an HTTP server on `127.0.0.1`; the completed run is the clean baseline above. The interrupted attempt is preserved separately in [sandbox-attempt.txt](captures/bk-h3-sensitivity-2026-11-29/sandbox-attempt.txt).

## Restoration and scope

After the mutation, `server/bugs.js` was restored from the tested commit. The restored file blob is `8f22f32b5096f361430d91e7acd73a05721f58cd`; `git diff --exit-code -- server/bugs.js` returned 0 and the lab checkout was clean before the final run. See [restoration identity](captures/bk-h3-sensitivity-2026-11-29/restored-source-identity.txt). The fault patch is retained outside the repository with SHA-256 `2e5310f37808d6d80e0ea2ca8d0378435609aafa6ad9961962cff9fae64eb850`; it is not part of this branch or release ([provenance](captures/bk-h3-sensitivity-2026-11-29/mutant-provenance.txt)).

This is one focused backend lifecycle sensitivity check on the stated SHA, with a temporary SQLite test database. It does not represent a full-suite run, browser verification, migration exercise, or release verification. No H3 release or release readiness is claimed.

## Review record

- Evidence PR: [#28](https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/pull/28).
- MK (`DizzyWaters`) was requested as reviewer on 2026-11-29. The substantive review has not yet been submitted, so its individual review link is pending; the PR conversation is the review location.
- No merge is requested or performed.
