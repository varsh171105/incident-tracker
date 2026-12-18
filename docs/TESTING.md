# Testing

The app is tested at three levels. All of them run with one command each, and none
needs MongoDB installed: the API and end-to-end tests start a real, temporary MongoDB
in memory with [mongodb-memory-server](https://github.com/typegoose/mongodb-memory-server).

| Level                               | Tools                                | Command              | Tests |
| ----------------------------------- | ------------------------------------ | -------------------- | ----- |
| API + unit (backend)                | Vitest, Supertest, in-memory MongoDB | `npm test -w server` | 49    |
| Components + pages (frontend)       | Vitest, Testing Library, jsdom       | `npm test -w client` | 39    |
| End-to-end (whole app in a browser) | Playwright                           | `npm run test:e2e`   | 7     |

`npm test` at the root runs the first two. GitHub Actions runs all three, plus
lint, format check and production build, on every push (`.github/workflows/ci.yml`).

## What is covered

### API (`server/tests/`)

Each test file starts its own in-memory MongoDB, and every test starts from an empty
database, so tests never depend on each other.

- **CRUD** (`incidents.crud.test.js`): create (trimming, defaults, timeline entry,
  internal fields hidden), get by id, update with change log, "no change" produces no
  entry, delete. Errors covered: every invalid field reported at once, unknown keys
  such as `status` rejected, whitespace-only values, malformed JSON, malformed id
  (400), missing incident (404), unknown route (404).
- **Workflow** (`incidents.workflow.test.js`): the full lifecycle to resolved,
  disallowed transitions (409, with the allowed next statuses in the message),
  resolution note required and whitespace-only notes rejected, re-opening clears the
  resolution, comments, default author.
- **List and stats** (`incidents.list.test.js`): pagination, filters (status,
  severity, `active`, exact service name), case-insensitive search over title, description and service,
  regex characters searched literally, severity sort order, invalid query parameters,
  repeated parameters rejected, stats with zero data, and mean time to resolve on known
  timestamps.
- **Unit** (`unit.test.js`): `canTransition` (including a consistency check of the
  whole transition table) and `escapeRegex`.

### Frontend (`client/src/**/*.test.js(x)`)

- `api/http.test.js`: JSON requests, query strings, `ApiError` with field errors,
  proxy 502 without JSON, network failure, 204 responses.
- `components/StatusControl.test.jsx`: only allowed moves are offered, note is sent
  trimmed, resolution note required, API errors keep the form open, re-open, skipped
  stops.
- `components/IncidentForm.test.jsx`: client validation, focus moves to the first
  invalid field, trimmed payload, server field errors mapped onto inputs, edit mode.
- `pages/IncidentsPage.test.jsx` (API module mocked): rendering rows, filters read
  from the URL, debounced search and service filter (one request, not one per
  keystroke), error and retry, empty state.
- `utils/*.test.js`: duration formatting and form validation rules.

### End-to-end (`e2e/incidents.spec.js`)

Playwright starts the full stack with `npm run dev:demo` and drives a real Chromium:

1. Report an incident → move to Investigating with a note → post an update → try to
   resolve without a note (blocked) → resolve → find it in the resolved list.
2. Empty report form shows what is missing and creates nothing.
3. Filters applied from the URL; "Clear filters".
4. Search narrows the list as you type.
5. The API refuses a disallowed status change with 409.
6. Delete with confirmation, then the incident is gone.
7. The dashboard renders its headline and board.

## Manual testing checklist

Run alongside the automated tests in the browser (`npm run dev:demo`), on desktop and
at a 375 px mobile width:

- [x] Dashboard headline and counts match the list filtered by `Active`.
- [x] Report an incident with the keyboard only (Tab, Space on severity, Enter).
- [x] For each of the five statuses, only the allowed next stops are clickable on the rail.
- [x] Re-open a resolved incident: resolution panel disappears, rail turns back to ink.
- [x] Edit severity: the change appears on the timeline as `Severity changed from "high" to "critical"`.
- [x] Stop the API while the app is open: pages show "server is not responding" with
      **Try again**; starting the API and retrying recovers.
- [x] Open `/incidents/<deleted id>` and `/does-not-exist`: clear not-found messages.
- [x] Mobile: the rail becomes vertical, the board stacks, the header wraps.

## Bugs found and fixed during development

| #   | Bug                                                                                                          | How it was found                        | Fix                                                                                   |
| --- | ------------------------------------------------------------------------------------------------------------ | --------------------------------------- | ------------------------------------------------------------------------------------- |
| 1   | An invalid severity produced two errors: the enum error plus a confusing "severityRank must be ≥ 0".         | Reviewing the model's validation output | The hook only sets `severityRank` for known severities.                               |
| 2   | An unknown request field was reported as `field: "body"` instead of its name.                                | Manual API test with `curl`             | `validate.js` reads the key names from Zod's `unrecognized_keys` issue.               |
| 3   | A stats test used an update pipeline, which Mongoose 9 rejects by default.                                   | Failing API test                        | The test sets `resolvedAt` from the stored `createdAt` instead.                       |
| 4   | In demo mode the API inherited `PORT=5173` from the environment and clashed with Vite.                       | Browser preview showed `HTTP 502`       | Demo mode always uses port 4000, the port the Vite proxy expects.                     |
| 5   | While the API was down, the UI showed a bare `Request failed (HTTP 502)`.                                    | Same preview session                    | Non-JSON 5xx responses get a message that says the server is not responding.          |
| 6   | The header's "Report incident" button was white text on white.                                               | Visual review                           | Explicit background and text colours.                                                 |
| 7   | An incident resolved straight from Investigating showed Identified and Monitoring as "Done".                 | Resolving an incident in the browser    | The rail reads the timeline and marks those stops "Skipped".                          |
| 8   | In the form, the Assignee input sat lower than Service when Service showed an error.                         | Visual review of the validation state   | `.field { align-content: start }` stops grid rows from stretching.                    |
| 9   | On mobile, labels on the vertical rail were misaligned, and tapping a stop left a hover style behind.        | Mobile viewport check                   | Fixed dot width, left-aligned text, hover styles only on `(hover: hover)` devices.    |
| 10  | `useApi` called `setState` synchronously inside an effect (extra render; flagged by the React Hooks linter). | ESLint                                  | `loading` is now derived from which request the current data belongs to.              |
| 11  | The "Incidents" nav item was not highlighted on detail and edit pages.                                       | Reviewing screenshots                   | Removed `end` from that `NavLink`.                                                    |
| 12  | Each letter typed in the new Service filter sent a request and added a browser-history entry.                | Pressing Back in the browser            | The box waits until typing stops and replaces the history entry, like the search box. |
| 13  | Adding the Service filter pushed the Sort box onto a row of its own.                                         | Looking at the page                     | The filter bar's grid has room for all five fields.                                   |

## Known limitations

See [README → Known limitations](../README.md#known-limitations).
