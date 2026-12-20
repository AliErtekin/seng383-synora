# Demo Script - v1.0 (M1-M8)

Use only synthetic demo accounts (all passwords: Demo1234!). The recording in docs/demo (made for v0.2) shows the real local frontend/API/database in explicit AI mock mode. A live Gemini call was verified separately on 2026-12-20 with `gemini-3.5-flash-lite`.

## Before recording or presenting

1. Follow README to install backend/frontend, seed and start them on ports 3001/5173. For a fresh synthetic database, stop the backend first and reset only its demo database before seeding.
2. For a live AI demonstration, start the backend with `node --env-file=.env src/server.js` using `AI_MODE=gemini`, the team's `GEMINI_API_KEY` and `GEMINI_MODEL=gemini-3.5-flash-lite`; the summary is labelled Gemini. If the network or provider fails, restart with `npm start` (AI_MODE=mock), which needs no key and is labelled mock.
3. Open GitHub Actions, Releases and the Jira board in separate tabs. Show actual current results.

## Demonstration

| Account | Action | Demonstrates |
|---|---|---|
| Parent | Sign in; show role workspace and add a weekly event | M1, M3 |
| Parent | Link teacher@synora.test with type Teacher | M2 |
| Teacher | Add a dated observation; edit it and show Edited | M5 |
| Teacher | Assign a task with area and a due date in the selected week | M4 |
| Child | Sign in; show only own tasks/schedule and mark the task done | M1, M4 |
| Teacher | Filter own assigned tasks and show Completed | M4 |
| Teacher | Generate specialist summary and show the AI-generated label (Gemini, or mock as a fallback) | M8 |
| Parent | Upload a PDF or supported image; show metadata, preview and download | M6 |
| Parent | Show weekly total/per-area completion and an empty week | M7 |
| Parent | Generate parent summary; open a source; save Helpful/Incorrect feedback | M8 |
| Parent / Teacher | Unlink teacher; show teacher no longer sees the child | M2 |
| Team | Show CI's 12 end-to-end tests (including M1–M8) and measured coverage; current Jira work | Process and quality |

## Reproduce the screen recording

From the repository root, after installing all dependencies and Playwright Chromium:

```bash
npx --prefix e2e playwright test --config=e2e/demo.config.js
```

This uses a fresh E2E database and synthetic exercise image. It records a WebM and chapter timing data; the committed MP4 adds English chapter captions and has no voice impersonation. The demo is separate from the normal CI tests.

## Remaining publication steps

Release v1.0 is published, and its CI checks passed. The final peer review and WebOnline submission still require confirmation. Use the v1.0 demo script for the in-person evaluation on 21 December. The team confirmed the final report and demo-link submission deadline on WebOnline as 3 January 2027 at 23:59 (Türkiye time).
