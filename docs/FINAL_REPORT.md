# SYNORA - Final Project Report

**Course:** SENG 383 - Software Project III, Fall 2026  
**Team:** SYNORA (G9, Section 2)  
**Authors:** Ali Ertekin, Muhammed Eren Yanık, Bora Yaman  
**Report date:** 2026-12-24  
**Status:** Final report for release v1.0 (M1–M8), prepared for WebOnline submission.

**Demo video:** [Watch/download the actual M1-M8 screen recording](https://github.com/AliErtekin/seng383-synora/blob/main/docs/demo/synora-v0.2-demo.mp4).
The approximately 1 minute 41 second v0.2 video uses real frontend/API/database interactions, synthetic accounts and explicit deterministic AI mock mode. English chapter captions are embedded; it does not claim a live Gemini call.

## 1. Purpose and scope

SYNORA brings parents, linked specialists and children together around a shared schedule, task list and record of observations. Adults can review documents, weekly statistics and source-linked AI summaries. AI supports human review; it does not issue a diagnosis, treatment recommendation or automated decision.

The required delivery is a locally runnable React/Vite frontend, Node.js/Express API and SQLite database. Cloud deployment, real personal data, invitations and an admin panel are outside scope.

## 2. Team and process

| Member | GitHub | Listed project role |
|---|---|---|
| Ali Ertekin | AliErtekin | Developer |
| Muhammed Eren Yanık | yanikeren | Developer |
| Bora Yaman | BoraY400 | Developer, project manager |

Planning and tracking use Jira project SCRUM. Changes use issue-key branches and commits, pull requests, teammate review and GitHub Actions. The repository contains the PMP, stable-ID SRS, implementation-aligned SDD, UI sketches and dated team meeting records. The 23 November instructor meeting was attended by all three team members; Eren reported no requested corrections. No additional meeting participation or instructor grading is inferred.

Repository: https://github.com/AliErtekin/seng383-synora  
Jira: https://g9synora.atlassian.net/jira/software/projects/SCRUM/boards/1

## 3. Implemented functionality

| Module | Implemented behavior | Main evidence |
|---|---|---|
| M1 | Email/password login, JWT, account-defined roles and role screens | auth tests, App tests, E2E Flows 1-2 |
| M2 | Parent links/unlinks specialists; current relationship checked on every child request | children/access tests, E2E Flow 1 |
| M3 | Adults add events; weekly calendar; child's upcoming events | events/screens tests, E2E Flow 2 |
| M4 | Adults assign area/due-date tasks; child completes; assigner sees persisted status | tasks tests, E2E Flow 2 |
| M5 | Linked specialists create dated observations; only linked author edits; Edited marker; child denied | v02 API/UI tests, M5-M7 browser test |
| M6 | PDF/PNG/JPEG/GIF/WebP upload, byte-type check, 5 MiB limit, metadata, authenticated preview/download | v02/file-API tests, M5-M7 browser test |
| M7 | Monday-based total and per-area completion rates; child/week isolation and empty states | v02 API/UI tests, M5-M7 browser test |
| M8 | Separate parent/specialist prompts, Gemini/mock boundary, AI label, valid sources and saved parent feedback | provider-contract/API/UI tests, E2E Flow 3 |

## 4. Architecture and data

The React client sends a JWT to Express. The server loads the current account, verifies role and current child access, validates input and queries SQLite. Data tables cover users, child profiles, specialist links, events, tasks, observations, documents and AI summaries. New tables are created without deleting an existing database. Documents store metadata and bytes together.

A unique child/specialist pair prevents duplicate relationships. An unlinked specialist loses access even with a still-valid token. Children cannot request observations, documents, statistics or summaries. Stored summaries and feedback belong to their requester, and source links recheck authorization.

SRS: [final Week 10 requirements](SRS.md)
SDD: [final Week 10 architecture, schema, routes and three sequence diagrams](SDD.md)
PMP: [project management plan (PMP-1 to PMP-6)](PMP.md)

## 5. AI implementation and limits

Only backend summary.js accesses the provider. In Gemini mode it requires the team's GEMINI_API_KEY and GEMINI_MODEL. Separate role prompts receive only authorized tasks, events and observations from the selected child/week. Gemini returns source IDs; unknown, duplicate or excessive IDs are rejected. The server renders short role-specific facts, rather than displaying arbitrary model-authored decisions or medical recommendations.

Mock mode is deterministic, clearly labelled and forced in E2E/CI. HTTP contract tests cover the real adapter shape using stubbed transport; a live call with the team's API key was verified on 2026-12-20 using `gemini-3.5-flash-lite`. Provider/configuration failures return a visible error and do not silently switch modes. Specialist membership is checked again after a provider response.

## 6. Verification

| Check | Result reported for v1.0 on 2026-12-20 |
|---|---|
| Backend (Jest + Supertest) | 76/76 tests passed; 8 suites |
| Frontend (Vitest + Testing Library) | 28/28 tests passed; 4 files |
| Frontend production build | Passed |
| Playwright | 12/12 tests passed in Chromium |
| Backend branch coverage | 92.07% |
| Frontend branch coverage | 88.88% |
| Automated demo recording | v0.2 recording against real local application |

Both unit-test runners enforce at least 60% branch coverage, the v1.0 requirement (raised from the 40% v0.2 gate). The separate SRS critical flows are: (1) specialist linking/unlinking and immediate denial, (2) assignment/completion/status across roles, and (3) role-based weekly summaries with source links, isolation and saved parent feedback. An additional browser test covers observations, files and statistics. Eight further end-to-end tests cover M1–M8 individually (`e2e/tests/modules.spec.js`).

Negative tests include unauthorized roles, another family's records, missing/invalid dates, unsupported and oversized files, cross-author edits, fabricated AI sources and unlinking while awaiting the provider. [Node CI run 41](https://github.com/AliErtekin/seng383-synora/actions/runs/47643897336) also passed Backend, Frontend and End-to-end (Playwright) on source commit `ad45e78854b7eee00f484b5f61e66f92baa9c90d`. The pull request was reviewed and merged. The v1.0 validation results are documented in [release notes](releases/v1.0.md), and the subsequent [documentation PR CI run](https://github.com/AliErtekin/seng383-synora/actions/runs/50654797153) passed.

## 7. Delivery status and remaining work

v0.0 and v0.1 are published. The Week 10 v0.2 implementation, final SRS/SDD, PMP-5 update, demo and this report draft were reviewed and merged in [PR #19](https://github.com/AliErtekin/seng383-synora/pull/19) with all three CI jobs green, and release [v0.2](https://github.com/AliErtekin/seng383-synora/releases/tag/v0.2) was published from the merged `main` commit.

PMP-5 now includes a [real signed-in Jira board screenshot](img/jira-board-v0.2.jpg) and an [authenticated API snapshot](evidence/jira-week10.md). The image shows the review-stage sprint before the final PMP-5 review transition. A live Gemini demonstration requires the team's credentials/model. PMP-6 was completed in Week 11. Release [v1.0](https://github.com/AliErtekin/seng383-synora/releases/tag/v1.0) was published in Week 12 (PR #24), and the live Gemini call was reported in PR #25. The final peer review was not required by the instructor. The v1.0 lab evaluation took place on Monday 21 December 2026.

The team confirmed the WebOnline final-report deadline as 3 January 2027 at 23:59 (Türkiye time). The final report must include the demo video link. No WebOnline upload or submission receipt is claimed here.

## 8. AI assistance declaration

The team used AI coding assistants, as permitted by the assignment:

- **OpenAI Codex** assisted Muhammed Eren Yanık with implementation, tests, documentation and the automated demo recording.
- **Claude (Anthropic)** assisted Ali Ertekin with implementation (backend routes, frontend screens and the Gemini/mock summary adapter), unit and end-to-end tests, CI configuration, project documentation (PMP, SRS, SDD, release notes, meeting records and this report) and Jira/GitHub coordination.

AI-generated changes went through the same process as any other change: issue-key branch, pull request, teammate review and the three GitHub Actions jobs before merge. No AI output was merged without passing the test suite. The team remains responsible for the code, and each member can explain the code they are responsible for.
