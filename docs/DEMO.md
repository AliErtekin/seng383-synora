# Demo Script - v0.2 (M1-M8)

Use only synthetic demo accounts (all passwords: Demo1234!). The recording in docs/demo demonstrates the real local frontend/API/database in explicit AI mock mode; it does not claim a live Gemini call.

## Before recording or presenting

1. Follow README to install backend/frontend, seed and start them on ports 3001/5173. For a fresh synthetic database, stop the backend first and reset only its demo database before seeding.
2. Keep AI_MODE=mock for a repeatable demonstration. A live provider demonstration is separate and requires the team's configured backend key/model.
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
| Teacher | Generate specialist summary and show explicit mock label | M8 |
| Parent | Upload a PDF or supported image; show metadata, preview and download | M6 |
| Parent | Show weekly total/per-area completion and an empty week | M7 |
| Parent | Generate parent summary; open a source; save Helpful/Incorrect feedback | M8 |
| Parent / Teacher | Unlink teacher; show teacher no longer sees the child | M2 |
| Team | Show CI's three critical flows and measured coverage; current Jira work | Process and quality |

## Reproduce the screen recording

From the repository root, after installing all dependencies and Playwright Chromium:

```bash
npx --prefix e2e playwright test --config=e2e/demo.config.js
```

This uses a fresh E2E database and synthetic exercise image. It records a WebM and chapter timing data; the committed MP4 adds English chapter captions and has no voice impersonation. The demo is separate from the normal CI tests.

## Remaining publication steps

The v0.2 PR must receive teammate review and pass CI before merge. The v0.2 tag/release must point to the merged implementation. The team confirmed the final report and demo-link submission deadline on WebOnline as 3 January 2027 at 23:59 (Türkiye time).
