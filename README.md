# Incident Tracker

[![CI](https://github.com/varsh171105/incident-tracker/actions/workflows/ci.yml/badge.svg)](https://github.com/varsh171105/incident-tracker/actions/workflows/ci.yml)

A full-stack **MERN** application where an engineering team logs technical incidents and
tracks each one until it is fixed: who reported it, how severe it is, who is on it, what
has been tried, and how long it took to resolve.

![Dashboard](docs/screenshots/dashboard.png)

**Stack:** MongoDB · Express 5 · React 19 · Node.js, with Vite, Zod, Mongoose, Vitest and Playwright.
**Author:** K R Varshitha ([github.com/varsh171105](https://github.com/varsh171105)), submitted for the Frigga Cloud Labs Software Developer Intern assessment.

---

## Contents

- [The problem](#the-problem)
- [Features](#features)
- [Technologies](#technologies)
- [Architecture](#architecture)
- [Setup and installation](#setup-and-installation)
- [Running the application](#running-the-application)
- [Testing](#testing)
- [Screenshots](#screenshots)
- [API reference](#api-reference)
- [AI development experience (Code0)](#ai-development-experience-code0)
- [Known limitations](#known-limitations)
- [Future improvements](#future-improvements)

## The problem

When a production system breaks, the work usually spreads across chat threads, calls and
memory. Questions like _Is anyone on this? What has been tried? Is it fixed or only being
watched? How long did it take?_ have no single answer, and the history is lost once the
thread scrolls away.

Incident Tracker gives each incident one place:

1. **Report** it with a severity (SEV1–SEV4) and the affected service.
2. **Move it through a clear lifecycle**: Open → Investigating → Identified → Monitoring → Resolved.
   The app enforces which moves are allowed and requires a resolution note to close.
3. **Keep a timeline**: every status change, edit and update is recorded with its author and time.
4. **See what needs attention** on a dashboard, along with the team's mean time to resolve (MTTR).

## Features

**Incident management**

- Report incidents with title, affected service, severity, description, reporter and optional assignee.
- Edit details. Each changed field is written to the timeline (for example `Severity changed from "high" to "critical"`).
- Delete with an explicit confirmation step.

**Status workflow**

- Five statuses with enforced transitions (see the [state diagram](docs/ARCHITECTURE.md#status-workflow)).
  The server rejects invalid moves with `409 Conflict`.
- The **status rail** on the detail page is also the control: only the moves allowed from the
  current status are clickable, and stops the incident skipped are marked "Skipped".
- Resolving requires a resolution note. Re-opening clears the old resolution.

**Timeline and collaboration**

- Chronological log of creation, status changes, edits and free-text updates.
- No login: type your name once in the **You** box, it is remembered in the browser, and
  every change you make is attributed to you.

**Finding incidents**

- Search across title, description and service (case-insensitive, debounced).
- Filter by status (including **Active** = not resolved), severity and service. Sort by
  newest, oldest, most severe or recently updated. Paginated.
- Filters live in the URL, so a filtered view can be bookmarked or shared.

**Dashboard**

- Live headline: _"7 incidents need attention. 1 is critical."_
- Mean time to resolve, resolved count and a severity breakdown of active incidents.
- Board of active incidents by lifecycle stage, plus recently resolved incidents with their resolution notes.

**Quality**

- Validation on both client and server, with every field error reported at once and shown
  next to the field.
- Consistent JSON errors (400 / 404 / 409 / 413 / 500), friendly messages and a
  **Try again** button when the server is unreachable.
- Responsive down to 375 px, keyboard accessible, visible focus, respects reduced motion.
- 95 automated tests (API, UI components and end-to-end), ESLint, Prettier and GitHub Actions CI.

## Technologies

| Area       | Technology                                                                                | Why                                                                                                      |
| ---------- | ----------------------------------------------------------------------------------------- | -------------------------------------------------------------------------------------------------------- |
| Database   | **MongoDB** with **Mongoose 9**                                                           | Incident documents with an embedded timeline map naturally to documents; aggregation pipeline for stats. |
| API        | **Node.js** + **Express 5**                                                               | Express 5 forwards async errors to the error handler, so no try/catch boilerplate.                       |
| Validation | **Zod 4**                                                                                 | Declarative schemas that also trim, default and convert input, with readable messages.                   |
| Frontend   | **React 19**, **React Router**, **Vite**                                                  | Component-based UI, client-side routing, fast dev server with an API proxy.                              |
| Styling    | CSS Modules + CSS custom properties                                                       | Scoped styles per component and one set of design tokens. No UI framework.                               |
| Testing    | **Vitest**, **Supertest**, **mongodb-memory-server**, **Testing Library**, **Playwright** | Real database in API tests, user-centred component tests, real browser for E2E.                          |
| Tooling    | ESLint, Prettier, GitHub Actions, Docker Compose (MongoDB)                                | Consistent code, automatic checks on every push, one-command database.                                   |

## Architecture

```mermaid
flowchart LR
    UI["React app<br/>localhost:5173"] -- "/api/* (Vite proxy)" --> API["Express API<br/>localhost:4000"]
    API --> V["Zod validation"] --> S["Service layer<br/>workflow rules, stats"] --> M["Mongoose model"] --> DB[("MongoDB")]
```

The backend is layered so each file has one job: **routes** → **validation middleware** →
**controllers** (HTTP only) → **services** (business rules) → **model** (schema). One error
handler shapes every error response. See **[docs/ARCHITECTURE.md](docs/ARCHITECTURE.md)** for
the request flow, data model, status workflow, validation and design decisions.

```
incident-tracker/
├── server/                    Express + MongoDB API
│   ├── src/
│   │   ├── app.js             builds the Express app (used by tests)
│   │   ├── server.js          connects to MongoDB and starts listening
│   │   ├── config/            environment variables, database connection
│   │   ├── constants/         statuses, severities, allowed transitions, limits
│   │   ├── models/            Mongoose schema (Incident + embedded timeline)
│   │   ├── validators/        Zod request schemas
│   │   ├── middleware/        validate(), error handler, 404
│   │   ├── controllers/       HTTP layer
│   │   ├── services/          business logic and queries
│   │   ├── routes/            URL → controller mapping
│   │   └── utils/             AppError, escapeRegex
│   ├── scripts/               seed.js, demo.js (in-memory DB), sample data
│   └── tests/                 API + unit tests
├── client/                    React app (Vite)
│   └── src/
│       ├── api/               fetch wrapper + one function per endpoint
│       ├── components/        StatusRail, StatusControl, IncidentForm, Timeline, …
│       ├── pages/             Dashboard, Incidents, Detail, New, Edit, 404
│       ├── hooks/             useApi (loading, errors, cancellation)
│       ├── context/           current user name
│       └── utils/             time formatting, form validation
├── e2e/                       Playwright end-to-end tests and screenshot capture
├── docs/                      architecture, testing, screenshots
└── docker-compose.yml         local MongoDB
```

## Setup and installation

### Prerequisites

- **Node.js 20.19 or newer** (developed on Node 26, CI runs Node 22) and npm.
- **MongoDB 7+** for normal use: a local install, Docker, or a free MongoDB Atlas cluster.
  _Not needed for demo mode or the tests._

### 1. Clone and install

```bash
git clone https://github.com/varsh171105/incident-tracker.git
cd incident-tracker
npm install
```

The repository is an npm workspace, so this single install covers both `server/` and `client/`.

### 2. Configure the API

```bash
cp server/.env.example server/.env
```

| Variable        | Default                                      | Description                                            |
| --------------- | -------------------------------------------- | ------------------------------------------------------ |
| `MONGODB_URI`   | `mongodb://127.0.0.1:27017/incident-tracker` | MongoDB connection string (local, Docker or Atlas).    |
| `PORT`          | `4000`                                       | API port. The React dev server proxies `/api` to 4000. |
| `CLIENT_ORIGIN` | `http://localhost:5173`                      | Origin allowed by CORS.                                |
| `NODE_ENV`      | `development`                                | `production` hides internal error messages.            |

The client needs no configuration in development. To call an API on a different origin,
set `VITE_API_URL` (see `client/.env.example`).

### 3. Start MongoDB

Pick one:

```bash
docker compose up -d
```

- or run a locally installed `mongod`,
- or create a free cluster on MongoDB Atlas and put its connection string in `MONGODB_URI`.

### 4. (Optional) Load sample data

```bash
npm run seed
```

This **replaces all incidents** in the configured database with 12 realistic sample incidents.

## Running the application

### Option A: demo mode (no MongoDB needed)

```bash
npm run dev:demo
```

Starts the API on an **in-memory MongoDB** preloaded with sample data, plus the React app.
Open **http://localhost:5173**. Data resets whenever the API restarts. The first run
downloads a MongoDB binary (about 85 MB).

### Option B: with your MongoDB

```bash
npm run dev
```

- React app: **http://localhost:5173**
- API: **http://localhost:4000/api** (health check: `/api/health`)

Both restart automatically when you change their code.

### All scripts (run from the repository root)

| Command                           | What it does                                                 |
| --------------------------------- | ------------------------------------------------------------ |
| `npm run dev`                     | API + React app in watch mode, using `MONGODB_URI`           |
| `npm run dev:demo`                | Same, with an in-memory database and sample data             |
| `npm run seed`                    | Replace all incidents with sample data                       |
| `npm test`                        | API tests and UI tests                                       |
| `npm run test:e2e`                | End-to-end tests in a real browser (see [Testing](#testing)) |
| `npm run lint` / `npm run format` | ESLint / Prettier                                            |
| `npm run build`                   | Production build of the React app into `client/dist`         |
| `npm run screenshots`             | Regenerate the images in `docs/screenshots`                  |

## Testing

| Level                 | Tools                                 | Command              | Tests |
| --------------------- | ------------------------------------- | -------------------- | ----- |
| API + unit            | Vitest, Supertest, in-memory MongoDB  | `npm test -w server` | 49    |
| UI components + pages | Vitest, Testing Library               | `npm test -w client` | 39    |
| End-to-end            | Playwright (real browser, full stack) | `npm run test:e2e`   | 7     |

```bash
npm test
```

For end-to-end tests, install a browser once with `npx playwright install chromium`, then:

```bash
npm run test:e2e
```

If Google Chrome is installed you can use it instead: `PW_CHANNEL=chrome npm run test:e2e`.

The API tests run against a real (temporary) MongoDB, not mocks, so queries, indexes,
validation and aggregations are tested for real. The main workflows covered:
report → investigate → update → resolve, invalid transitions (409), required resolution
note, re-open, edit with change log, delete, search with special characters, filters,
pagination, stats/MTTR, and every validation error path.

**[docs/TESTING.md](docs/TESTING.md)** lists what each test file covers, the manual test
checklist, and **the 13 bugs found and fixed during development**.

## Screenshots

| Incident list (sorted by severity)                   | Incident detail with the status rail and timeline                                                                                                                            |
| ---------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| ![Incident list](docs/screenshots/incident-list.png) | ![Incident detail](docs/screenshots/incident-detail.png)                                                                                                                     |
| **Resolving requires a note**                        | **Resolved incident**                                                                                                                                                        |
| ![Status change](docs/screenshots/status-change.png) | ![Resolved incident](docs/screenshots/resolved-incident.png)                                                                                                                 |
| **Report form with validation**                      | **Mobile**                                                                                                                                                                   |
| ![Report form](docs/screenshots/report-form.png)     | <img src="docs/screenshots/mobile-dashboard.png" width="48%" alt="Mobile dashboard"> <img src="docs/screenshots/mobile-detail.png" width="48%" alt="Mobile incident detail"> |

## API reference

Base URL: `http://localhost:4000/api`. Request and response bodies are JSON.
Successful responses use `{ "data": ... }`. Errors use
`{ "error": { "message": "...", "details": [{ "field": "...", "message": "..." }] } }`.

| Method   | Path                      | Description                                                                                                                                                         | Success                           |
| -------- | ------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------- | --------------------------------- |
| `GET`    | `/health`                 | API and database status                                                                                                                                             | 200 (503 if the database is down) |
| `GET`    | `/incidents`              | List. Query: `status` (`open`…`resolved` or `active`), `severity`, `service`, `search`, `sort` (`newest`, `oldest`, `severity`, `updated`), `page`, `limit` (1–100) | 200 `{ data, pagination }`        |
| `GET`    | `/incidents/stats`        | Counts by status, active by severity, MTTR in minutes                                                                                                               | 200                               |
| `POST`   | `/incidents`              | Report: `title`, `description`, `severity`, `service`, `reportedBy`, `assignee?`                                                                                    | 201                               |
| `GET`    | `/incidents/:id`          | One incident with its timeline                                                                                                                                      | 200                               |
| `PATCH`  | `/incidents/:id`          | Edit `title`, `description`, `severity`, `service`, `assignee` (+ `author`)                                                                                         | 200                               |
| `PATCH`  | `/incidents/:id/status`   | Change status: `status`, `note` (required for `resolved`), `author?`                                                                                                | 200, 409 if not allowed           |
| `POST`   | `/incidents/:id/comments` | Add an update: `message`, `author?`                                                                                                                                 | 201                               |
| `DELETE` | `/incidents/:id`          | Delete                                                                                                                                                              | 204                               |

Example:

```bash
curl -X POST http://localhost:4000/api/incidents \
  -H 'Content-Type: application/json' \
  -d '{"title":"Checkout API returning 502","description":"40% of checkout requests fail since 14:05","severity":"critical","service":"payments-api","reportedBy":"Priya"}'

curl -X PATCH http://localhost:4000/api/incidents/<id>/status \
  -H 'Content-Type: application/json' \
  -d '{"status":"monitoring"}'
# → 409 {"error":{"message":"Cannot change status from \"open\" to \"monitoring\". Allowed next statuses: investigating, resolved"}}
```

## AI development experience (Code0)

### Tools

- **Code0 (CodeZero) VS Code extension**, v2.3.4, used for the four tasks below. I chatted
  through OpenRouter's free models. For the two tasks that change code I used **Normal** mode,
  where Code0 asks before every edit and every command.
- **Claude Code**, an AI coding assistant, wrote most of the initial application, tests and
  documentation. Those commits carry a `Co-Authored-By` trailer. It also guided my review of
  Code0's work in tasks 2 to 4: it suggested what to check, pointed out problems and gave me
  the code for the fixes. I made the edits, ran the tests and checked
  the result in the browser myself.

### What these tasks showed about working with AI tools

- **A claim is not a result.** Code0 reported "49 passed" although its own test command had
  just exited with an error. The claim was true, but only running the tests showed that.
- **A passing test proves little until you see it fail.** Switching the feature off for a
  moment showed that the new test really guards it.
- **Working is not the same as finished.** Code0's Service filter passed its own test, but
  using it in the browser showed problems the test did not look for.

### Tasks where I used Code0

| #   | Task                                                               | How Code0 helped                                                                                                                                                              | What I verified independently                                                                                                                                                                                                                                                                                                                                                                                      | Outcome                                                                                                 |
| --- | ------------------------------------------------------------------ | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------ | ------------------------------------------------------------------------------------------------------- |
| 1   | **Planning:** write down the project structure before coding       | I gave it the stack, the features, the incident fields and the folders I wanted. It wrote a short plan that explains what each folder is for, and changed no code.            | Compared with the final repository, the `client`/`server` split and the `models`, `routes`, `controllers` and `middleware` folders match. The plan was too small in other ways: the app also needed `services` and `validators`, a fourth severity and two more statuses.                                                                                                                                          | A written plan from before any code existed. The final design goes further than it.                     |
| 2   | **Understanding:** trace what happens when an incident is resolved | It listed seven steps from `IncidentDetailPage.jsx` to the MongoDB save, with the file, function and line number of each.                                                     | I opened the main files, such as `IncidentDetailPage.jsx` and `incidentService.js`. The steps and line numbers were right, but it left out `StatusControl.jsx` (where the note is typed), the Zod rule that requires the note (`incidentSchemas.js`) and the Vite proxy between the two servers. I also added a temporary `console.log` to `changeStatus` and saw it print when I resolved an incident in the app. | A correct but incomplete map, completed from the code.                                                  |
| 3   | **Testing:** cover the API's `service` filter, which had no test   | It read the existing tests and the filter code, then wrote a test with three services that checks an exact match, a match in capitals, and that a partial name finds nothing. | I ran the suite myself (49 passed), then commented out the filter: the new test failed because all three incidents came back. I restored the line and all 49 passed again.                                                                                                                                                                                                                                         | Commit `85588e7`. API tests went from 48 to 49.                                                         |
| 4   | **Building:** add a Service filter to the incident list            | It added the input, kept the value in the URL, made **Clear filters** include it, and updated the tests.                                                                      | In the browser, the Back button went back one letter at a time: every keystroke sent a request and added a history entry. The review also found a **Sort** box pushed onto its own row, a test name that promised more than it checked, and two lines that failed the format check.                                                                                                                                | I fixed all four. The box now waits until typing stops, and the test counts requests. Commit `bf77725`. |

## Known limitations

- **No authentication.** Anyone who can open the app can create, edit and delete incidents.
  The **You** name is self-declared and stored in the browser. A real deployment needs
  login (e.g. SSO) and roles.
- **No real-time updates.** Changes by other people appear after a refresh or a new action.
- **Concurrent changes:** if two people change the same incident at the same moment, both
  timeline entries are kept but the last status written wins (no optimistic locking).
- **Search** uses a case-insensitive regular expression, which cannot use an index. Fine
  for thousands of incidents; at larger scale it should move to a text or Atlas Search index.
- **The Service filter needs the full service name** (`payments-api`, not `payments`). A list
  of known services to pick from would be easier to use.
- **Dashboard board** shows up to 100 active incidents (the API's maximum page size); the
  counts above it are always complete.
- **Timeline is embedded** in the incident document. Ideal for normal incidents, but an
  incident with tens of thousands of updates would approach MongoDB's 16 MB document limit.
- **Status and severity lists are defined twice** (server and client). The server is the
  source of truth, but the two files must be kept in sync by hand.
- **Deployment** is not included. `npm run build` produces static files for any host, and
  the API runs with `npm start -w server`.
- **Demo mode** keeps data only in memory; it is lost when the API stops.

## Future improvements

- Login with roles (reporter, responder, admin), and assignees picked from a team list.
- Notifications (Slack or email) when a SEV1 is reported or an incident goes unassigned.
- Create incidents automatically from monitoring alerts via a webhook.
- Live updates with Server-Sent Events, so the dashboard behaves like a status board.
- Post-incident review template on resolve (root cause, impact, follow-up actions).
- Response-time targets per severity, with a warning when an incident is close to breaching them.

## License

[MIT](LICENSE) © 2026 K R Varshitha
