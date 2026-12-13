# Front Row: Event Ticket Booking System

A full-stack event ticketing app built test-first for the Incubyte TDD kata. People can browse upcoming concerts, conferences, matches and plays, search and filter them, book tickets and cancel bookings. Admins manage the catalogue.

- **Backend**: Node.js, TypeScript, Express 5, SQLite (file-based, via `better-sqlite3`), JWT auth, zod validation
- **Frontend**: React 19, TypeScript, Vite, Tailwind CSS 4, React Router
- **Tests**: Jest and Supertest for the API (114 tests, 100% line coverage); Vitest and Testing Library for the SPA (39 tests, 93% line coverage). See [TEST_REPORT.md](TEST_REPORT.md).

![Events dashboard](docs/screenshots/03-events-dashboard.png)

---

## Contents

1. [Features](#features)
2. [Running locally](#running-locally)
3. [API reference](#api-reference)
4. [Business rules and how they are enforced](#business-rules-and-how-they-are-enforced)
5. [Architecture](#architecture)
6. [Testing and the TDD workflow](#testing-and-the-tdd-workflow)
7. [Screenshots](#screenshots)
8. [Design decisions and trade-offs](#design-decisions-and-trade-offs)
9. [My AI Usage](#my-ai-usage)

---

## Features

**Everyone (signed in)**
- Register and log in (JWT stored client-side; you are logged out automatically if the token expires).
- Dashboard of upcoming events, styled as tickets with date, category, venue, price and seats left.
- Search by name, plus filters for venue, category, date range (in your local time zone), price range and "include past events". Text filters are debounced.
- **Book** button that opens a ticket-count picker with a running total. It is disabled when the event is **sold out** or has **already started**, and the button text says which.
- **My bookings**: upcoming bookings and history (cancelled or past events). Each booking shows the total paid, booking time and status. **Cancel** appears only where cancelling is still allowed and asks for confirmation first.

**Admins**
- "Manage events" console listing every event, past ones included, with stats (upcoming, sold out, seats on sale).
- Create and edit events (edits send only the changed fields), **add seats**, and delete events (with confirmation).
- A clear error when an event code is already in use.

The layout is responsive: a single column with a collapsible menu on phones, and grids or tables on larger screens. Dialogs are labelled, close on Escape and lock background scroll. Toasts are announced to screen readers.

---

## Running locally

### Prerequisites

- **Node.js 20 or newer** (developed on Node 22) and npm
- No database server is needed. SQLite stores its data in a file (`backend/data/app.db`), which is created automatically.

### 1. Install

```bash
git clone <this-repo> event-ticket-booking
cd event-ticket-booking
npm run install:all          # installs root, backend and frontend dependencies
```

### 2. Configure the API

```bash
cp backend/.env.example backend/.env
```

| Variable | Default | Purpose |
| --- | --- | --- |
| `PORT` | `4000` | API port |
| `DATABASE_PATH` | `./data/app.db` | SQLite file (relative to `backend/`) |
| `JWT_SECRET` | dev-only fallback | **Required in production.** Use a long random string. |
| `JWT_EXPIRES_IN` | `8h` | Token lifetime |
| `CORS_ORIGIN` | any origin | Comma-separated list of allowed origins |
| `ADMIN_EMAIL` / `ADMIN_PASSWORD` | `admin@example.com` / `Admin@12345` | Admin account created by the seed script |

### 3. Seed an admin and sample events

Public sign-up only ever creates regular users, so admins are created by the seed script:

```bash
npm run seed
```

It is safe to re-run. Accounts and event codes that already exist are skipped.

### 4. Start both apps

```bash
npm run dev
```

- SPA: **http://localhost:5173**
- API: **http://localhost:4000** (the Vite dev server proxies `/api` to it)

Log in as the seeded admin (`admin@example.com` / `Admin@12345`), or register a new user.

You can also run them separately:

```bash
npm --prefix backend run dev     # API with live reload (tsx watch)
npm --prefix frontend run dev    # SPA
```

### Production build

```bash
npm run build                               # backend -> backend/dist, frontend -> frontend/dist
NODE_ENV=production JWT_SECRET=... node backend/dist/server.js
```

Serve `frontend/dist` from any static host. If the API lives on another origin, set `VITE_API_URL` at build time.

### Tests

```bash
npm test                 # both suites
npm run test:coverage    # both suites with coverage
```

---

## API reference

All responses are JSON. Errors always look like this:

```json
{ "error": { "code": "INSUFFICIENT_SEATS", "message": "Only 4 seats available; you requested 6" } }
```

Validation errors also include `details: [{ field, message }]`. Protected routes need `Authorization: Bearer <token>`.

| Method and path | Auth | Body or query | Success |
| --- | --- | --- | --- |
| `POST /api/auth/register` | none | `{ name, email, password }` (password ≥ 8 characters) | `201 { token, user }` |
| `POST /api/auth/login` | none | `{ email, password }` | `200 { token, user }` |
| `GET /api/events` | user | none | `200 Event[]`: upcoming events, soonest first |
| `GET /api/events/search` | user | `name, venue, category, dateFrom, dateTo, minPrice, maxPrice, includePast` | `200 Event[]` |
| `POST /api/events` | **admin** | `{ code, name, venue, category, startsAt, price, seatsAvailable }` | `201 Event` |
| `PUT /api/events/:id` | **admin** | any subset of the event fields | `200 Event` |
| `DELETE /api/events/:id` | **admin** | none | `204` |
| `POST /api/events/:id/add-seats` | **admin** | `{ "seats": 50 }` | `200 Event` |
| `POST /api/events/:id/book` | user | `{ "tickets": 2 }` | `201 Booking` |
| `GET /api/bookings/me` | user | none | `200 Booking[]`, newest first |
| `POST /api/bookings/:id/cancel` | owner | none | `200 Booking` |
| `GET /api/health` | none | none | `200 { status: "ok" }` |

**Event**: `{ id, code, name, venue, category, startsAt, price, seatsAvailable }`. Categories are `concert`, `conference`, `sports`, `theatre`, `comedy`, `festival`, `workshop` and `other`. `startsAt` is an ISO-8601 timestamp, and prices have at most 2 decimal places.

**Booking**: `{ id, userId, eventId, tickets, totalPrice, status, bookedAt, cancelledAt, canCancel, event }`. `status` is `confirmed` or `cancelled`.

**Search**: text filters match substrings and ignore case. `%` and `_` are matched literally. Date and price bounds are inclusive. A plain `YYYY-MM-DD` date covers that whole UTC day; the SPA sends local-day bounds instead. Events that have already started are excluded unless `includePast=true`.

| Status | Codes |
| --- | --- |
| 400 | `VALIDATION_ERROR`, `INVALID_JSON` |
| 401 | `UNAUTHORIZED`, `INVALID_TOKEN`, `INVALID_CREDENTIALS` |
| 403 | `FORBIDDEN` (not an admin), `NOT_BOOKING_OWNER` |
| 404 | `EVENT_NOT_FOUND`, `BOOKING_NOT_FOUND`, `NOT_FOUND` |
| 409 | `EMAIL_TAKEN`, `DUPLICATE_EVENT_CODE`, `INSUFFICIENT_SEATS`, `EVENT_ALREADY_STARTED`, `BOOKING_ALREADY_CANCELLED` |

---

## Business rules and how they are enforced

| Rule | Where it is enforced |
| --- | --- |
| **Unique event code**: create and update are rejected with `409 DUPLICATE_EVENT_CODE`. Codes are stored upper-case and compared case-insensitively; an update may keep the event's own code. | `EventService.assertCodeAvailable`, backed by a `UNIQUE COLLATE NOCASE` column |
| **Ticket count**: a whole number ≥ 1 (`400`) and no more than the seats available (`409`). Seats never change when a request is rejected. | `bookTicketsSchema` and `BookingService.book` |
| **No past events**: an event whose start time is at or before now cannot be booked (`409 EVENT_ALREADY_STARTED`). | `hasStarted()` and `BookingService.book` |
| **Booking record**: stores user, event, tickets, `total = price at booking time × tickets` (in integer cents), booking time and status. Later price changes do not affect existing bookings. | `bookings` table and `BookingService.book` |
| **Cancellation**: only the owner may cancel (admins included in the restriction), only before the event starts, and only once. Cancelling marks the booking `cancelled` and returns its tickets. | `BookingService.cancel` |
| **No overselling under concurrency**: seats are taken with a conditional `UPDATE ... WHERE seats_available >= n` inside a transaction. Cancellations flip status with `WHERE status = 'confirmed'`, so seats can't be returned twice. | `EventRepository.takeSeats` and `BookingRepository.markCancelled` |

Events must also start in the future when created or moved. Deleting an event deletes its bookings (`ON DELETE CASCADE`).

---

## Architecture

```
backend/src
├── app.ts                 # Express app factory (routes, middleware, error handler)
├── container.ts           # Composition root: wires repositories -> services
├── server.ts              # Process entry point (real clock, file DB, listen)
├── config.ts              # Environment configuration
├── db/database.ts         # SQLite connection, versioned migrations, transaction helper
├── domain/                # Pure types and rules: Event, Booking, User, money, errors, Clock
├── repositories/          # SQL only (User, Event, Booking) + shared row mapper
├── services/              # Business rules: AuthService, EventService, BookingService, TokenService
├── validation/            # zod schemas for bodies, params and queries
├── http/middleware/       # authenticate, requireRole, error handling
├── http/routes/           # Thin controllers: validate -> call service -> shape response
└── scripts/seed.ts

frontend/src
├── api/                   # Typed fetch client, endpoints, shared types
├── auth/AuthContext.tsx   # Session state and auto-logout on 401
├── components/            # EventCard, BookingDialog, SearchFilters, admin dialogs, Modal, Toast...
├── pages/                 # Auth, Events dashboard, My bookings, Admin
└── lib/                   # Availability rule, formatting, hooks
```

How the design follows SOLID:

- **Single responsibility**: routes only translate HTTP, services hold the rules, repositories hold the SQL, and the domain holds pure logic.
- **Dependency inversion**: services receive their repositories, a `Clock` and a `Transaction` runner through their constructors. Tests swap in a `FakeClock` and hand-written fakes. `createApp(container)` takes a fully wired container, so every test gets an isolated app with its own database.
- **Open/closed**: schema changes are new entries in an append-only migration list, tracked with SQLite's `user_version`. Errors are typed (`AppError` subclasses with stable codes) and rendered in one place.
- **Money** is stored as integer cents (paise) and exposed as decimals, so `1499.99 × 3` is exact.

---

## Testing and the TDD workflow

The commit history follows **red → green → refactor** for each feature:

```
test: specify ticket booking rules                                  ← red (tests fail)
feat: book tickets atomically with seat checks and price snapshot   ← green
...
refactor: share event row mapping and centralise not-found errors   ← refactor, tests stay green
```

Run `git log --oneline` to see the full sequence: health and database, auth, event creation, listing and search, update and delete, booking, add seats, my bookings, cancellation, refactors, then the frontend.

- **Backend integration tests** drive the real HTTP API against a real SQLite file per test file, with a controllable clock.
- **Backend unit tests** use fakes to simulate races (oversell, double cancel) that are hard to trigger over HTTP.
- **Frontend tests** render components and pages with Testing Library and mock `fetch` at the network boundary. One of these caught a real bug (an unchanged start time was being re-sent on edit, which would also have blocked editing past events). It was fixed test-first; see commits `test(frontend): cover dashboard...` and `fix(frontend): never re-send...`.

Full results: [TEST_REPORT.md](TEST_REPORT.md).

---

## Screenshots

| | |
| --- | --- |
| **Login**<br>![Login](docs/screenshots/01-login.png) | **Registration validation**<br>![Register](docs/screenshots/02-register-validation.png) |
| **Booking dialog**<br>![Booking](docs/screenshots/04-booking-dialog.png) | **Search and filters**<br>![Filters](docs/screenshots/05-search-filters.png) |
| **My bookings**<br>![My bookings](docs/screenshots/06-my-bookings.png) | **Cancel confirmation**<br>![Cancel](docs/screenshots/07-cancel-confirm.png) |
| **Admin: manage events**<br>![Admin](docs/screenshots/08-admin-manage-events.png) | **Admin: duplicate event code rejected**<br>![Duplicate code](docs/screenshots/09-admin-duplicate-code.png) |
| **Admin: add seats**<br>![Add seats](docs/screenshots/10-admin-add-seats.png) | **Mobile**<br><img src="docs/screenshots/11-mobile-events.png" width="260"> <img src="docs/screenshots/12-mobile-bookings.png" width="260"> |

---

## Design decisions and trade-offs

- **SQLite** keeps setup to `npm install` while still being a real, file-backed relational database with transactions, foreign keys and constraints. The repository layer isolates SQL, so moving to PostgreSQL would mean changing the repositories and the driver, not the services.
- **Express 5** forwards errors thrown in async handlers automatically, so routes need no try/catch.
- **Cancelled bookings are kept** (status `cancelled` plus `cancelledAt`) rather than deleted, so users keep their history.
- **Admins can't cancel other users' bookings**. The brief says "only the user who made it".
- **JWT in localStorage** is simple and fine for this scope. A production app would likely use httpOnly cookies with CSRF protection, refresh tokens, rate limiting on auth routes and audit logging.
- **Deleting an event removes its bookings**. A real system would probably soft-delete or refund instead.

---
# My AI Usage

## Tools Used

- **Claude (Anthropic), Opus model:** Used throughout the development process as a pair programmer for implementation, testing, debugging, frontend development, and documentation.
- **ChatGPT (OpenAI):** Used to understand assessment requirements, discuss technical approaches, identify potential edge cases, review documentation, and improve project explanations.

## How I Used AI

I used AI tools as development assistants throughout the Event Ticket Booking System kata.

- **Planning:** Used AI to break down the assessment into smaller development tasks and understand the required backend, frontend, and database architecture.
- **Test-Driven Development:** Used Claude to draft test cases based on the business requirements and follow the Red-Green-Refactor approach.
- **Implementation:** Claude assisted with backend APIs, authentication, database operations, booking workflows, and React frontend components.
- **Debugging:** Used AI assistance to investigate test failures, validation issues, and frontend problems.
- **Code Review:** Used AI to identify edge cases, discuss improvements, and review implementation decisions.
- **Documentation:** Used Claude and ChatGPT to improve README documentation, explain technical decisions, and organise the AI usage records.

## Reflection

Using AI changed the way I approached development. Instead of spending all my time writing boilerplate code, I could focus more on understanding requirements, reviewing implementations, and testing different scenarios.

The biggest benefit was getting help with edge cases and exploring alternative solutions. However, I also realised that blindly accepting AI-generated code can create problems. I made an effort to review suggestions, understand the implementation, and test the functionality rather than relying on AI responses without verification.

Overall, AI helped me work more efficiently, but understanding the code and taking responsibility for the final implementation remained important throughout the project.

The relevant AI conversation history and session share links are available in the `prompts/` directory.
### Reflection

Using AI changed my role from writing every line to specifying behaviour and reviewing it. TDD made that safe: because the tests encoded the brief's rules before the code existed, I could judge AI-generated code by whether it met an agreed specification, rather than whether it merely looked plausible. The biggest gains were speed on boilerplate (validation schemas, repository mapping, accessible dialogs) and the breadth of edge cases suggested. The main risk was accepting code without understanding it. I countered that by reading each diff, keeping layers small and single-purpose, and making sure I can explain every design decision above, including the concurrency guards and integer-cents money handling.
