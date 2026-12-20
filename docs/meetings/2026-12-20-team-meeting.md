# Team Meeting Notes – Week 12

**Date:** 2026-12-20
**Team:** SYNORA

## Attendees

| Name | GitHub |
|---|---|
| Ali Ertekin | AliErtekin |
| Muhammed Eren Yanık | yanikeren |
| Bora Yaman | BoraY400 |

## Topics discussed

- Release v1.0 (M1–M8) merged in PR #24 and published as GitHub release `v1.0`.
- Bug fixing and polish (SCRUM-44): readable demo data for the summary-isolation example, event dates in the AI summary instead of raw UTC timestamps, and no known vulnerabilities left in production dependencies.
- Final README update and v1.0 release notes (SCRUM-45).
- End-to-end test for each of M1–M8 already in CI since Week 11; all 12 Playwright tests pass.
- Live Gemini call verified with the team's key (SCRUM-68, PR #25): `gemini-2.5-flash` is closed to new keys, `gemini-3.5-flash-lite` works. The backend now logs why a summary fails, without the key. Tests and CI keep using mock mode.
- Final evaluation preparation: the demo runs from a freshly seeded database; Gemini mode with the local `.env`, mock mode as a fallback. Every member attends the lab evaluation on Monday, 21 December.
- Open items: final peer review; final report with the demo video link on WebOnline (deadline to be confirmed with the instructor).
