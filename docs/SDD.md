# Software Design Document (SDD)

**Team name:** SYNORA
**Version:** ☐ First version (Week 6) ☒ Final (Week 10)
**Last updated:** 2026-12-06

## 1. Architecture Overview

The React client calls an Express REST API. The API verifies the JWT, reads the current account and specialist relationship, and then accesses SQLite. Documents are stored as bytes in SQLite; the summary adapter calls Gemini or a deterministic mock and accepts only references to authorized weekly records.

```mermaid
flowchart TB
    Client["React client"] --> API["Express routes"]
    API --> Access["JWT, role and current child access"]
    Access --> SQLite[("SQLite")]
    Access --> Summary["Summary adapter"]
    Summary --> Gemini["Gemini REST API"]
    Summary --> Mock["Deterministic mock"]
```

| Layer | Technology |
|---|---|
| Frontend | React, Vite, native Fetch and FormData |
| Backend | Node.js 20+, Express, JWT, bcryptjs; Multer memory upload with a 5 MiB limit |
| Database | SQLite through better-sqlite3; CREATE TABLE IF NOT EXISTS on startup |
| AI | Backend-only Gemini generateContent REST adapter; AI_MODE=mock or gemini |
| Tests / CI | Jest + Supertest, Vitest + Testing Library, Playwright; GitHub Actions |

## 2. Module Design

| Module | Main components | Implements requirements |
|---|---|---|
| M1 | Login.jsx, App.jsx, auth.js, routes/auth.js | FR-M1-01–04 |
| M2 | Workspace.jsx, Specialists.jsx, routes/children.js, access.js | FR-M2-01–06 |
| M3 | Schedule.jsx, dates.js, routes/events.js | FR-M3-01–03 |
| M4 | Tasks.jsx, ChildHome.jsx, routes/tasks.js | FR-M4-01–04 |
| M5 | Observations.jsx, routes/observations.js | FR-M5-01–03 |
| M6 | Documents.jsx, api.js documentBlob, routes/documents.js | FR-M6-01–04 |
| M7 | Statistics.jsx, WeekPicker.jsx, routes/stats.js, week.js | FR-M7-01–03 |
| M8 | Summary.jsx, routes/summaries.js, summary.js | FR-M8-01–07 |

The module names above are actual files. An account's role is loaded on each authenticated request. access.js checks the current parent ownership, specialist link or child's own profile; a previously issued JWT does not preserve a deleted link. M5–M8 exclude the child role before reading records. Only a currently linked specialist can create an observation, and only its linked author can edit it.

## 3. Data Model

### Accounts, relationships and activities

```mermaid
erDiagram
    USER ||--o{ CHILD_PROFILE : "owns as parent"
    USER ||--o| CHILD_PROFILE : "has as child"
    USER ||--o{ SPECIALIST_LINK : "is linked"
    CHILD_PROFILE ||--o{ SPECIALIST_LINK : "has"
    CHILD_PROFILE ||--o{ EVENT : "has"
    CHILD_PROFILE ||--o{ TASK : "has"
    USER {
        int id PK
        string email UK
        string display_name
        string password_hash
        string role
    }
    CHILD_PROFILE {
        int id PK
        int parent_user_id FK
        int child_user_id FK, UK
    }
    SPECIALIST_LINK {
        int id PK
        int child_id FK
        int specialist_user_id FK
        string specialist_type
    }
    EVENT {
        int id PK
        int child_id FK
        int created_by_user_id FK
        string title
        datetime starts_at
    }
    TASK {
        int id PK
        int child_id FK
        int assigned_by_user_id FK
        string title
        string description
        string development_area
        date due_date
        string status
        datetime completed_at
    }
```

### Observations, documents and summaries

```mermaid
erDiagram
    CHILD_PROFILE ||--o{ OBSERVATION : "has"
    CHILD_PROFILE ||--o{ DOCUMENT : "has"
    CHILD_PROFILE ||--o{ AI_SUMMARY : "has"
    USER ||--o{ OBSERVATION : "writes"
    USER ||--o{ DOCUMENT : "uploads"
    USER ||--o{ AI_SUMMARY : "requests"
    OBSERVATION {
        int id PK
        int child_id FK
        int author_user_id FK
        date observed_on
        string text
        datetime edited_at
    }
    DOCUMENT {
        int id PK
        int child_id FK
        int uploaded_by_user_id FK
        string file_name
        string mime_type
        blob contents
        datetime uploaded_at
    }
    AI_SUMMARY {
        int id PK
        int child_id FK
        int requested_by_user_id FK
        string reader_role
        date week_start
        string summary_text
        string source_refs_json
        string provider
        string feedback
        datetime created_at
    }
```

- specialist_links has a unique (child_id, specialist_user_id) pair. Unlinking preserves existing records.
- An observation starts with edited_at=NULL; an author update sets it, enabling the Edited label.
- Task status is pending/completed. Development areas are cognitive, language, motor, social-emotional and self-care.
- Selected weeks start on Monday and end before the following Monday. Tasks use due_date, observations use observed_on and events use starts_at, adjusted with the viewer's UTC offset tz in minutes. Weekly rates are rounded to whole percentages; a week with no tasks returns percentage=null and an empty state.
- Documents accept PDF, PNG, JPEG, GIF and WebP signatures, with a 5 MiB maximum. The submitted MIME header/extension is not trusted. List queries omit contents. Viewing and downloading both require an authenticated, currently authorized request.
- Summaries belong to their requester and retain the reader role, provider, authorized source references and optional helpful/incorrect parent feedback.

## 4. API / Interfaces

The client sends Authorization: Bearer &lt;token&gt;. Missing/invalid sessions return 401, denied roles or relationships 403, missing scoped records 404 and invalid data 400. Uploads additionally return 413 for size limits and 415 for unsupported bytes. Provider/configuration/validation failures return 503 without silently changing to mock mode.

| Method | Endpoint | Description | Module |
|---|---|---|---|
| POST | /api/auth/login | Email/password → JWT and role from account | M1 |
| GET | /api/auth/me | Current account and child's own profile ID when applicable | M1 |
| GET | /api/children | Parent's own or specialist's currently linked children | M2 |
| GET / POST | /api/children/{childId}/specialists | Parent lists or links by email and specialistType | M2 |
| DELETE | /api/children/{childId}/specialists/{linkId} | Parent removes relationship after UI confirmation | M2 |
| GET | /api/children/{childId}/events?weekStart=YYYY-MM-DD&tz=180 | Weekly events (parent, linked specialist, child) | M3 |
| POST | /api/children/{childId}/events | Adult adds title and startsAt with UTC offset | M3 |
| GET | /api/children/{childId}/events/{eventId} | Scoped source record | M3 |
| GET | /api/children/{childId}/tasks?assignedBy=me | Authorized task list; optional assigner filter | M4 |
| POST | /api/children/{childId}/tasks | Adult adds title, description, developmentArea, dueDate | M4 |
| GET | /api/children/{childId}/tasks/{taskId} | Scoped source record | M4 |
| PATCH | /api/children/{childId}/tasks/{taskId}/status | Own child sets completed; completion is idempotent | M4 |
| GET / POST | /api/children/{childId}/observations | Adults list; linked specialist adds observedOn and text (1–4000 chars) | M5 |
| GET | /api/children/{childId}/observations/{observationId} | Scoped source record for adults | M5 |
| PATCH | /api/children/{childId}/observations/{observationId} | Linked author changes observedOn/text; sets editedAt | M5 |
| GET / POST | /api/children/{childId}/documents | Adult lists metadata or uploads one multipart file field | M6 |
| GET | /api/children/{childId}/documents/{documentId}/content?download=true | Authenticated bytes; optional attachment response | M6 |
| GET | /api/children/{childId}/stats?weekStart=YYYY-MM-DD | Total and per-area completion counts/rates | M7 |
| POST | /api/children/{childId}/summaries | Adult supplies weekStart and optional integer tz | M8 |
| GET | /api/children/{childId}/summaries/{summaryId} | Requester's saved summary, subject to current child access | M8 |
| PUT | /api/children/{childId}/summaries/{summaryId}/feedback | Requesting parent saves helpful or incorrect | M8 |

### AI boundary

summary.js is the only provider boundary. In gemini mode, GEMINI_API_KEY and GEMINI_MODEL are required on the backend. The request uses Google's generateContent endpoint and x-goog-api-key header. Parent and specialist system prompts differ; the input contains only the selected child's authorized tasks, events and observations for the selected week, not account tables, password hashes, JWTs or document bytes.

Gemini returns a structured list of source IDs. The server rejects unknown, duplicate or excessive IDs, then renders short source-grounded facts with role-specific wording (including development areas for specialists). Arbitrary model-authored recommendations are not displayed. Potentially clinical/imperative source excerpts are replaced by a record label; full authorized records remain accessible through source links. This extractive design prevents model prose from becoming an automated diagnosis, treatment recommendation or decision.

Mock mode is deterministic and makes no external request. It is explicit in the UI and forced in Playwright/CI. Access is checked again after awaiting the provider, so unlinking during generation prevents persistence and return of the summary. A live Gemini call requires the team's own configured credentials; local/provider-contract tests use a mocked HTTP transport and do not claim a successful live call.

References: [Gemini generateContent](https://ai.google.dev/api/generate-content), [structured output](https://ai.google.dev/gemini-api/docs/structured-output).

## 5. Critical Flows

The same three flows appear in SRS section 4 and e2e/tests/critical-flow.spec.js.

### Flow 1. Parent links and unlinks a specialist

```mermaid
sequenceDiagram
    actor Parent
    actor Specialist
    participant UI as React
    participant API as Express
    participant DB as SQLite
    Parent->>UI: Link registered specialist
    UI->>API: POST specialist relationship
    API->>DB: Verify ownership and insert unique link
    API-->>UI: Linked specialist
    Specialist->>API: Read child tasks with JWT
    API->>DB: Verify current relationship
    API-->>Specialist: Authorized records
    Parent->>UI: Confirm unlink
    UI->>API: DELETE relationship
    API->>DB: Delete link
    Specialist->>API: Retry with same JWT
    API->>DB: Check current relationship
    API-->>Specialist: 403; child omitted from list
```

### Flow 2. Task assignment and completion

```mermaid
sequenceDiagram
    actor Specialist
    actor Child
    participant UI as React
    participant API as Express
    participant DB as SQLite
    Specialist->>UI: Assign task
    UI->>API: POST task
    API->>DB: Verify link; save pending
    Child->>UI: Mark own task done
    UI->>API: PATCH task status
    API->>DB: Verify identity; persist completed
    Specialist->>UI: Open assigned tasks
    UI->>API: GET tasks assignedBy=me
    API->>DB: Verify link; read status
    API-->>UI: Completed task
```

### Flow 3. Role-based AI summary

```mermaid
sequenceDiagram
    actor Reader as Parent or linked specialist
    participant UI as React
    participant API as Express
    participant DB as SQLite
    participant AI as Gemini or mock
    Reader->>UI: Choose week and generate
    UI->>API: POST summary
    API->>DB: Verify access and select weekly records
    API->>AI: Role-specific prompt; authorized records
    AI-->>API: Selected source IDs
    API->>DB: Recheck current relationship
    API->>API: Validate IDs and render grounded facts
    API->>DB: Save requester's summary
    API-->>UI: AI-generated label and source links
    Reader->>UI: Open source link
    UI->>API: Authenticated GET source record
    API->>DB: Verify current access and child scope
    API-->>UI: Source details
    opt Requesting parent
        Reader->>UI: Mark Helpful or Incorrect
        UI->>API: PUT feedback
        API->>DB: Verify requester and save
    end
```

## 6. User Interface

Parents and specialists select a child and use Schedule, Tasks, Observations, Documents, Statistics and AI summary tabs. Only parents have Specialists. ChildHome displays only the child's tasks and upcoming schedule. Forms show validation/provider errors and preserve unsaved text after a failed observation save. Statistics and summaries have a Monday week selector. Source links load protected record details with the JWT, and document viewing/downloading uses authenticated blob requests.

| Screen | Existing sketch | Module |
|---|---|---|
| Sign-in | [Sign-in](img/sign-in.svg) | M1 |
| Parent dashboard | [Parent dashboard](img/parent-dashboard.svg) | M3, M4, M5, M7, M8 |
| Parent specialist links | [Specialist links](img/specialist-links.svg) | M2 |
| Specialist workspace | [Specialist workspace](img/specialist-workspace.svg) | M2, M3, M5, M7, M8 |
| Task assignment | [Task assignment](img/task-assignment.svg) | M4 |
| Child home | [Child workspace](img/child-workspace.svg) | M3, M4 |
| Documents | [Documents](img/documents.svg) | M6 |

Actual v0.2 implementation: [AI summary screen](img/v0.2-summary.png).

## 7. Change Log

| Date | Change | By |
|---|---|---|
| 2026-11-08 | First version and seven UI sketches. | SYNORA team |
| 2026-11-08 | AI provider set to Gemini API; briefly marked final in Week 6. | SYNORA team |
| 2026-11-14 | Returned to first version; final due in Week 10. | SYNORA team |
| 2026-11-22 | Recorded events tz parameter and development areas. | SYNORA team |
| 2026-12-06 | Final Week 10 design aligned with actual M1–M8 files, schema, routes, AI boundary and three critical flows. | SYNORA team |
