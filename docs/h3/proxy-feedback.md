# H3 tagged-release proxy feedback

Recorded on 2026-12-03. Participant: **EM — E.Mihailovskis (`RS77713`), disclosed delivery-team proxy**, not an external customer. Release: [v0.2.0][release], annotated tag object `d675a879de8c99f8e2bb3ed8a62e998b81e33eb4`, resolved commit **`90176e2d56567ba118fe95a877adcd0bb0705c69`**. [Release-commit CI][ci] passed.

## Environment and assistance

The assistant prepared a separate detached checkout of the tag, installed with pinned npm 11.19.1 on Windows x64/Node 24.21.0, verified native SQLite 3.53.4 and built the client. `start:isolated` selected fresh synthetic SQLite storage and `127.0.0.1:61241`. Home displayed server status `ok`. EM then opened the supplied address in Chrome and provided the screenshots below during the guided exercise. The assistant explained how to reach Report Bug and suggested the synthetic title and next status change. These were assisted observations, not an unaided usability trial.

Original screenshots are copied without alteration; the [manifest][manifest] records source filenames and SHA-256 digests. The last image contains EM's supplied arrows. Images show application content without an address bar; their association with the prepared session follows the conversation and supplied address, rather than an independently visible build identifier.

## Expected versus observed

| Step | Expected | Actual supplied evidence and scope |
| --- | --- | --- |
| Find a failed execution | A failed result can be selected as a Bug source. | [Run list][runs] shows Account Flows Suite, one failed result. EM asked where to create a Bug and received navigation guidance; [creation form][blank] identifies source result #2/run #1. Discoverability assistance was needed. |
| Submit with blank title | Visible title error, useful focus and retained other inputs. | [Blank-title screen][blank] shows the title error/focus border, Steps=`3`, Expected=`535426`, Actual=`526526`, severity Major. This image does not independently establish a zero-request/network count; automated checks remain separate evidence. |
| Complete title and create | Saved confirmation, details and retained execution source. | [Created Bug][created] shows Bug #1, title `Login fails with valid credential`, successful creation, status open, severity Major, test case #2/source result #2/run #1 and the supplied synthetic reproduction text. These inputs exercise the workflow; they are not validation of a real login defect. |
| Make an allowed status change and navigate | Saved status changes while source identity remains associated. | [List][list] and [detail][detail] show in-progress. Detail retains test case #2/source result #2/run #1 and the reproduction text; updated timestamp changes from `17:41:55.821Z` to `17:43:02.087Z`. This supports the displayed save/navigation result. A browser reload was requested but not explicitly confirmed, so a separate personal reload check is not claimed. |
| Evaluate editing | Participant identifies an actual difficulty or desired improvement. | [Annotated editor][request] shows Steps, Expected and Actual combined in one Description field. EM explicitly requested three separate fields. |

## Participant feedback and decision

EM's actual response:

> i need that steps are seperate field , expected seperate, actual seperate

Decision: accept this as one bounded improvement, [H4 issue #32][issue]. Editing should provide the same three reproduction fields as creation and preserve each value on save/reopen. Existing descriptions, immutable origin, lifecycle and recovery behavior must remain compatible. The [H4 scope and assurance plan](../h4/change-plan.md) defines proposed before/after criteria and review responsibilities. This is a selected improvement, not an implemented result.

This bounded team-proxy exercise provides actual feedback. It does not establish broad accessibility/cross-browser acceptance, historical-data migration, independent network traces or an external-user study. No additional screenshot or repeated walkthrough is required solely to relabel these observations.

[release]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/releases/tag/v0.2.0
[ci]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/actions/runs/47154514860
[issue]: https://github.com/RS77713/Software-Engineering2---Group-Project---Managment-Tool/issues/32
[manifest]: ../evidence/captures/em-h3-proxy-2026-12-03/manifest.json
[runs]: ../evidence/captures/em-h3-proxy-2026-12-03/01-test-runs.png
[blank]: ../evidence/captures/em-h3-proxy-2026-12-03/02-blank-title-retained-fields.png
[created]: ../evidence/captures/em-h3-proxy-2026-12-03/03-bug-created.png
[list]: ../evidence/captures/em-h3-proxy-2026-12-03/04-bug-list-in-progress.png
[detail]: ../evidence/captures/em-h3-proxy-2026-12-03/05-saved-in-progress-detail.png
[request]: ../evidence/captures/em-h3-proxy-2026-12-03/06-requested-separate-fields.png
