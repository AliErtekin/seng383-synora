# Project Management Plan (PMP)


| Section | Content | Required by |
|---|---|---|
| PMP-1 | Project, Jira setup, team and roles | Weeks 4–5 |
| PMP-2 | Work packages (epics) and sprint plan | Week 6 |
| PMP-3 | Development progress review | Week 7 |
| PMP-4 | Midterm progress baseline | Week 8 |
| PMP-5 | Release v0.2 progress review | Week 10 |
| PMP-6 | Retrospective | Week 11 |

---

## PMP-1. Project and Team

### Project and Jira Setup

**Project in one sentence:** An AI-assisted web platform that brings parents, specialists and children together around a shared schedule, task list and record of observations, with role-based AI summaries that support human decisions.
**Jira project key:**  SCRUM
**Jira board link:**  https://g9synora.atlassian.net/jira/software/projects/SCRUM/boards/1

### Team and Roles

| Name | Jira / GitHub username | Role |
|---|---|---|
| Ali Ertekin | AliErtekin | developer |
| Muhammed Eren Yanık | yanikeren | developer |
| Bora Yaman | BoraY400 | developer, project manager |

---

## PMP-2. Plan

### Work Packages (Epics)


| Epic | Owner | Number of tasks | Planned sprint(s) |
|---|---|---|---|
| M1 | Ali Ertekin | 10 | Sprint 1,2,3,4 |
| M2 | Muhammed Eren Yanık | 3 | Sprint 2 |
| M3 | Ali Ertekin | 2 | Sprint 2 |
| M4 | Ali Ertekin | 2 | Sprint 2 |
| M5 | Ali Ertekin | 2 | Sprint 3 |
| M6 | Ali Ertekin | 2 | Sprint 3 |
| M7 | Ali Ertekin | 2 | Sprint 3 |
| M8 | Ali Ertekin | 3 | Sprint 3,4|
| DESIGN | Ali Ertekin | 4 | Sprint 2,3 |

### Sprint Plan


| Sprint | Weeks | Sprint goal | Ends with |
|---|---|---|---|
| Sprint 1 | 5 | Walking skeleton and PMP section 2 | Walking skeleton (v0.0), Week 6 |
| Sprint 2 | 6-9 | M1-M4: login, specialist linking, schedule, tasks | Release v0.1, mid-term (Week 9) |
| Sprint 3 | 10 | M5-M8: entries, documents, statistics, AI summary | Release v0.2, Week 10 |
| Sprint 4 | 11-12 | Bug fixing, final polish, retrospective | Release v1.0, final |

---

## PMP-3. Progress Review: Mid-term (v0.1)

**Jira board screenshot:** ![Jira board at release v0.1](img/jira-board-v0.1.png)

*Historical status at release v0.1 (Week 8, 2026-11-21). The revised schedule places PMP-3 in Week 7; this retained release snapshot is not retrodated.*

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| PMP-1 | Project and Jira setup, team and roles | Done |
| PMP-2 | Work packages and sprint plan | Done |
| DESIGN | SRS and SDD first version (Week 6) | In progress (first version done; final version due in Week 10) |
| M1 | Walking skeleton (v0.0); login API, login page and role-based screens; first end-to-end test in CI | In progress (v0.1 scope done: 7 of 8 tasks; final README and v1.0 release planned for Sprint 4) |
| M2 | Link and unlink specialists, linked specialists screen, access check for unlinked specialists | Done |
| M3 | Schedule events API and weekly schedule view | Done |
| M4 | Tasks API and task screens for parent, specialist and child | Done |

**Changes to the plan (if any):**

- The Section 2 mid-term evaluation is in Week 9, so Sprint 2 was extended to Weeks 6–9.
- A task for the first end-to-end test and the v0.1 release (SCRUM-59) was added under M1, which now has 8 tasks.
- The DESIGN epic was added for the requirements and design documents. The AI provider for M8 is the Gemini API, with a mock mode for tests and CI.
- The M2 epic is owned by Muhammed Eren Yanık.
- The SENG 440 test team was cancelled by the instructor; weekly team meetings are recorded in `docs/meetings/` instead.

---

## PMP-4. Midterm Progress Baseline (Week 8)

**Jira board screenshot:** ![Jira board at release v0.1](img/jira-board-v0.1.png)

*Status in Week 8, before Sprint 3. Release v0.2 (M1–M8) is due in Week 10.*

| Epic | Planned for this point | Status (Done / In progress / Not started) |
|---|---|---|
| M1–M4 | Release v0.1 | Done (v0.1 released; see PMP-3) |
| M5 | Specialist entries API with edited mark, entries screen | Not started (Sprint 3) |
| M6 | Document upload and download API, documents screen | Not started (Sprint 3) |
| M7 | Weekly statistics API, statistics screen | Not started (Sprint 3) |
| M8 | AI summary module with mock mode, summary screen with source links | Not started (Sprint 3) |
| DESIGN | Final SRS and SDD | Not started (Week 10) |

**Changes to the plan (if any):**

- Sprint 3 covers Week 10 only, so M5–M8, end-to-end tests for the three critical flows and the final SRS and SDD must be finished in one sprint.

---

## PMP-5. Progress Review: v0.2 (Week 10)

**Recorded:** 2026-12-06. [PR #19](https://github.com/AliErtekin/seng383-synora/pull/19) was reviewed and merged, and release [v0.2](https://github.com/AliErtekin/seng383-synora/releases/tag/v0.2) was published from the merged `main` commit.
**Jira board:** https://g9synora.atlassian.net/jira/software/projects/SCRUM/boards/1
**Jira board screenshot:** ![Authenticated Sprint 3 board, 2026-12-06, before the final PMP-5 review transition](img/jira-board-v0.2.jpg)

**Jira evidence:** [Sprint 3 API snapshot](evidence/jira-week10.md). The screenshot shows 10 implementation tasks In Review and PMP-5 In Progress at capture time; the v0.1 image above is historical.

| Epic / task | Planned for Week 10 | Verified progress at this review |
|---|---|---|
| M1–M4 | Preserve the working v0.1 features | Implemented; existing tests retained; current-link access reused |
| M5 / SCRUM-35–36 | Dated specialist entries, own-author edits, Edited label | Implemented, tested and merged |
| M6 / SCRUM-37–38 | PDF/image upload, metadata, view/download; child denied | Implemented and tested; 5 MiB and byte-type validation |
| M7 / SCRUM-39–40 | Weekly total and per-area completion rates | Implemented and tested; child/week isolation and empty weeks |
| M8 / SCRUM-41–42 | Role-specific summaries, source links, feedback, mock CI | Gemini adapter and deterministic mock implemented/tested; a live call with the team's key is not verified |
| DESIGN / SCRUM-63 | Final SRS and SDD aligned to implementation | Final versions merged in PR #19 |
| Quality / SCRUM-62 | Three SRS critical E2E flows and branch coverage ≥40% | 76 backend + 28 frontend tests; 4 browser tests including all three critical flows passed locally |
| Release v0.2 | Reviewed, green CI, merged and tagged | Done: [PR #19](https://github.com/AliErtekin/seng383-synora/pull/19) reviewed and merged with all three CI jobs green; tag and release [v0.2](https://github.com/AliErtekin/seng383-synora/releases/tag/v0.2) published |

**CI evidence:** [Node CI run 41](https://github.com/AliErtekin/seng383-synora/actions/runs/47643897336) passed Backend, Frontend and End-to-end (Playwright) against source commit `ad45e78854b7eee00f484b5f61e66f92baa9c90d`. Later evidence/report-only updates do not change this source code.

**Measured branch coverage:** backend 92.07%, frontend 88.88% on the implemented v0.2 scope. Both test runners enforce a 40% minimum. These measurements do not establish a successful live Gemini call.

**Changes to the plan:**

- The instructor's revised email sets PMP-5 in Week 10, PMP-6 in Week 11, v1.0/final peer review in Week 12 and the in-person final evaluation on Monday 21 December (Week 13). Every team member must attend.
- SCRUM-62 tracks Eren's integration/testing contribution; SCRUM-63 tracks final design documents. Existing module owners remain unchanged. M1 now has 9 tasks and DESIGN has 4.
- SCRUM-46 was moved to Sprint 3 and renamed for this Week 10 v0.2 review; SCRUM-43 retains the Week 8 baseline.
- The team confirmed that the WebOnline deadline for the final report, including the demo video link, is 3 January 2027 at 23:59 (Türkiye time). A report draft and real screen-recorded demo are prepared; no WebOnline submission is claimed.
- The Week 10 team meeting (2026-12-06) is recorded in docs/meetings/2026-12-06-team-meeting.md; the 23 November meeting with the instructor is in docs/meetings/2026-11-23-team-meeting.md.

---

## PMP-6. Retrospective (Week 11)

*Recorded 2026-12-11, after release v0.2.*

- What worked well in using Jira:
  - Every branch, commit and pull request carried its Jira key, so the GitHub for Jira integration showed the code, pull requests and CI behind each task.
  - The fixed epic structure (PMP-1 to PMP-6, M1 to M8, plus DESIGN) kept the PMP-2 work-package table and the board in step; each progress review could be checked against the board.
  - One sprint per release (v0.0, v0.1, v0.2, v1.0) gave each sprint a clear goal, and the In Review status matched the pull-request review step.
  - Board screenshots and the board itself served as evidence in the progress reviews (PMP-3, PMP-5).
- What we would do differently:
  - Start development earlier and spread it evenly: most of M1–M4 was built in the week before the mid-term, and M5–M8 arrived as one large pull request on the last day of Week 10. Smaller pull requests per task would be easier to review.
  - Approve every pull request before merging: several pull requests were merged first and approved afterwards.
  - Keep Jira assignees equal to the person doing the work, and split tasks between members from the start; some tasks were assigned to one member but implemented by another under an integration task.
  - Set up Jira before the first commit: the first commits were made before the project existed in Jira and carry no keys.
  - Check the course schedule before planning: the sprint plan and the SRS/SDD version labels had to be changed several times as the schedule was clarified.
