# Architecture

This document explains how the Incident Tracker is put together and why. For setup
and usage, see the [README](../README.md).

## Overview

```mermaid
flowchart LR
    subgraph Browser
        UI["React app<br/>(Vite, React Router)"]
    end
    subgraph Node.js
        API["Express 5 REST API"]
        V["Zod validation"]
        S["Service layer<br/>(business rules)"]
        M["Mongoose model"]
    end
    DB[("MongoDB<br/>incidents collection")]

    UI -- "JSON over HTTP /api/*" --> API
    API --> V --> S --> M --> DB
```

- **Frontend** (`client/`): a single-page React app. In development Vite serves it on
  port 5173 and proxies every `/api` request to the API on port 4000, so the browser
  only ever talks to one origin.
- **Backend** (`server/`): an Express 5 API organised in layers, each with one job.
- **Database**: one MongoDB collection, `incidents`. Each incident embeds its timeline.

## Backend layers

A request flows through these layers in order:

| Layer       | Folder                                                    | Responsibility                                                                             |
| ----------- | --------------------------------------------------------- | ------------------------------------------------------------------------------------------ |
| Routes      | `src/routes/`                                             | Map URL + method to a controller; attach validation.                                       |
| Validation  | `src/validators/`, `src/middleware/validate.js`           | Check and clean `params`, `query` and `body` with Zod. Puts the result on `req.validated`. |
| Controllers | `src/controllers/`                                        | Translate HTTP to function calls and back. No business rules.                              |
| Services    | `src/services/`                                           | Business rules (status workflow, change log, stats) and database access.                   |
| Model       | `src/models/`                                             | Mongoose schema: field types, limits, indexes. Last line of defence for data integrity.    |
| Errors      | `src/utils/AppError.js`, `src/middleware/errorHandler.js` | One place that turns every error into `{ error: { message, details } }`.                   |

`src/app.js` builds the Express app without starting it, and `src/server.js` connects
to MongoDB and starts listening. Keeping them apart lets the tests run the real app
in memory with Supertest.

### Example: changing an incident's status

```mermaid
sequenceDiagram
    participant UI as React (StatusControl)
    participant R as Route + validate()
    participant C as Controller
    participant S as incidentService.changeStatus
    participant DB as MongoDB

    UI->>R: PATCH /api/incidents/:id/status { status, note, author }
    R->>R: Zod: valid id? known status? note present if resolving?
    alt invalid input
        R-->>UI: 400 { error: { message, details[] } }
    end
    R->>C: req.validated
    C->>S: changeStatus(id, body)
    S->>DB: findById(id)
    alt not found
        S-->>UI: 404 Incident not found
    end
    S->>S: canTransition(current, requested)?
    alt not allowed
        S-->>UI: 409 Cannot change status from "x" to "y"
    end
    S->>S: set resolvedAt / clear it on re-open, push timeline entry
    S->>DB: save() (runs schema validators)
    S-->>C: updated incident
    C-->>UI: 200 { data: incident }
```

## Data model

One document per incident. The timeline is **embedded** because it is always read
together with its incident, never on its own, and an incident only collects a handful
of entries. One read returns everything the detail page needs, and a status change plus
its timeline entry are saved in one atomic write.

```js
Incident {
  title: String            // 5–120 chars
  description: String      // 10–5000 chars
  severity: 'critical' | 'high' | 'medium' | 'low'
  severityRank: Number     // 0–3, derived from severity, used for sorting (hidden from API)
  status: 'open' | 'investigating' | 'identified' | 'monitoring' | 'resolved'
  service: String          // affected service, e.g. "payments-api"
  reportedBy: String
  assignee: String | null
  resolutionNote: String | null   // required to resolve, cleared on re-open
  resolvedAt: Date | null         // set when resolved, cleared on re-open
  timeline: [{
    type: 'created' | 'status_change' | 'comment' | 'updated',
    fromStatus?, toStatus?, message?, author, createdAt
  }]
  createdAt, updatedAt     // Mongoose timestamps
}
```

**Indexes:** `{ status: 1, createdAt: -1 }` for the default filtered list, and
`{ severityRank: 1, createdAt: -1 }` for "most severe first".

**Why `severityRank`?** Sorting the string `severity` alphabetically would give
critical, high, low, medium. A numeric copy, kept in sync by a `pre('validate')` hook,
lets MongoDB sort by urgency and use an index.

## Status workflow

```mermaid
stateDiagram-v2
    [*] --> open
    open --> investigating
    open --> resolved
    investigating --> identified
    investigating --> monitoring
    investigating --> resolved
    identified --> investigating
    identified --> monitoring
    identified --> resolved
    monitoring --> investigating
    monitoring --> resolved
    resolved --> open: re-open
```

The rules live in one table, `STATUS_TRANSITIONS` in
`server/src/constants/incident.js`, and are checked by `canTransition()`. The UI keeps
a copy (`client/src/constants/incident.js`) only so it can avoid offering moves the
server would refuse. The server always decides.

Status cannot be changed through the general `PATCH /api/incidents/:id` route (its
schema rejects a `status` key). That way every status change goes through the
workflow check and is recorded on the timeline.

## Validation: two layers

1. **Zod at the API boundary** (`validators/incidentSchemas.js`) trims strings, applies
   defaults, converts query-string numbers, rejects unknown keys, and produces readable
   per-field messages, all reported at once.
2. **Mongoose schema** (`models/Incident.js`) repeats the essential constraints, so even
   a script that bypasses the API cannot store invalid data.

The React form validates a third time, for instant feedback only. If the server still
rejects something, the form maps the server's `details[]` back onto its fields.

Two security-relevant details:

- **Search** is user text placed inside a MongoDB regex. It is escaped first
  (`utils/escapeRegex.js`) so `(500` cannot crash the query and a crafted pattern cannot
  make it slow.
- **Query parameters** are validated as plain strings or enums. A repeated parameter
  (`?status=a&status=b`) arrives as an array and is rejected, so request input can
  never inject MongoDB operators into a filter.

## Error handling

Every error response has the same shape:

```json
{
  "error": {
    "message": "Validation failed",
    "details": [{ "field": "title", "message": "Title is required" }]
  }
}
```

| Situation                                                             | Status |
| --------------------------------------------------------------------- | ------ |
| Invalid body, query or id; malformed JSON                             | 400    |
| Incident not found; unknown route                                     | 404    |
| Status change not allowed by the workflow                             | 409    |
| Body larger than 100 kb                                               | 413    |
| Unexpected error (logged on the server; message hidden in production) | 500    |
| Health check while the database is disconnected                       | 503    |

Express 5 passes rejected promises from async handlers to the error handler
automatically, so controllers contain no `try/catch`.

On the frontend, `api/http.js` turns every failure (an API error, a proxy 502, or no
network at all) into an `ApiError` whose message can be shown as-is. Pages show it
with a **Try again** button.

## Frontend structure

```
client/src/
├── api/          http.js (fetch wrapper, ApiError) and incidents.js (one function per endpoint)
├── components/   Reusable UI: StatusRail, StatusControl, IncidentForm, IncidentList, Timeline…
├── constants/    Status/severity vocabulary shared by the components
├── context/      CurrentUser: the "You" name used as author of changes
├── hooks/        useApi: loading/error state, request cancellation, reload
├── pages/        One component per route
└── utils/        Time formatting and form validation (pure functions, unit-tested)
```

Decisions worth knowing:

- **Filters live in the URL** (`/incidents?status=active&severity=high`). A filtered
  view survives a refresh, works with the back button and can be shared as a link.
- **Requests are cancellable.** `useApi` passes an `AbortSignal` to every request and
  aborts the previous one when its inputs change, so a slow, outdated response can
  never overwrite a newer one, for example while typing in search.
- **Search is debounced** (300 ms) so typing sends one request, not one per keystroke.
- **No global state library.** Each page loads what it needs. After a mutation the API
  returns the updated incident and the page simply replaces its data with it.
- **CSS Modules** scope styles to each component, so class names cannot clash.
- **The status rail is the status control.** Only the moves the workflow allows are
  rendered as buttons, so the UI cannot offer an invalid action.

## Routes

| Path                  | Page                                                                                       |
| --------------------- | ------------------------------------------------------------------------------------------ |
| `/`                   | Dashboard: live headline, severity breakdown, active incidents by stage, recently resolved |
| `/incidents`          | Searchable, filterable, paginated list                                                     |
| `/incidents/new`      | Report an incident                                                                         |
| `/incidents/:id`      | Detail: status rail, description, resolution, timeline, updates                            |
| `/incidents/:id/edit` | Edit title, service, severity, description and assignee                                    |
