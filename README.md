# Sweety – Blood Glucose Tracker

Sweety is a small full-stack web app where a person with diabetes can record up to **4 blood glucose readings a day** and view **daily, month-to-date and previous-month reports**.

**Tech stack:** React (Vite) · Node.js + Express · PostgreSQL · JWT authentication · bcrypt · Recharts

## Features

- Sign up and log in (passwords hashed with bcrypt, sessions use JWT)
- Each user only ever sees and changes their own readings
- Add, view, edit and delete readings (date, time slot, value in mg/dL)
- Four time slots: Morning (fasting), After breakfast, After lunch, After dinner
- Clear error messages for every validation rule (see [Validation rules](#validation-rules))
- Reports with highest, lowest, average (1 decimal) and number of readings:
  - **Daily** – the selected date, plus a list of each reading with its slot
  - **Month-to-date** – 1st of the month up to the selected date
  - **Previous month** – the whole month before the selected date's month
- Friendly empty states when there is no data
- Charts for each report (bonus), light/dark theme, responsive layout
- Frontend tests with React Testing Library for the reading form (bonus)
- Expired sessions send the user back to the login page with a message

## Screenshots

> Add your screenshots (or a link to the screen recording) here before submitting.

| Screen | Image |
| --- | --- |
| Login | `docs/screenshots/login.png` |
| Dashboard | `docs/screenshots/dashboard.png` |
| Add reading (with a validation error) | `docs/screenshots/add-reading.png` |
| Reading history (edit / delete) | `docs/screenshots/history.png` |
| Reports | `docs/screenshots/reports.png` |

Screen recording: _add link here_

## Project structure

```
sweety-blood-glucose-tracker/
├── backend/
│   ├── app.js                 Express app (routes + middleware, no listen)
│   ├── server.js              Starts the server after the DB connects
│   ├── config/db.js           PostgreSQL connection pool
│   ├── controllers/           auth, readings and report logic
│   ├── middleware/            JWT authentication
│   ├── routes/                API route definitions
│   ├── utils/                 Shared date helpers and reading rules
│   ├── database/
│   │   ├── schema.sql         Tables, constraints and index
│   │   └── seed.js            Demo user + sample readings
│   ├── tests/                 Jest + Supertest API tests
│   └── .env.example           Every environment variable needed
└── frontend/
    └── src/
        ├── pages/             Login, Register, Dashboard, AddReading, ReadingHistory, Reports
        ├── components/        Layout, Sidebar, BottomNavigation, ProtectedRoute, ThemeToggle
        ├── constants/         Time slot names and labels
        ├── services/          API client (axios) and API calls
        ├── utils/             Small helpers (today's date)
        └── test/              Test setup (React Testing Library)
```

## Prerequisites

- [Node.js](https://nodejs.org/) 20.19 or newer (with npm)
- [PostgreSQL](https://www.postgresql.org/download/) 14 or newer, running locally
- `psql` command-line tool (installed with PostgreSQL) or a tool like pgAdmin

## Installation

```bash
git clone https://github.com/GANESHA-S/sweety-blood-glucose-tracker.git
cd sweety-blood-glucose-tracker

# backend dependencies
cd backend
npm install

# frontend dependencies
cd ../frontend
npm install
```

## Database setup

1. **Create the database** (the name must match `DB_NAME` in your `.env`):

   ```bash
   psql -U postgres -c "CREATE DATABASE sweety_db;"
   ```

2. **Create the tables** by running the schema file from the project root:

   ```bash
   psql -U postgres -d sweety_db -f backend/database/schema.sql
   ```

   (With pgAdmin: create a database named `sweety_db`, open the Query Tool and run the contents of `backend/database/schema.sql`.)

3. **Create your environment file:**

   ```bash
   cd backend
   cp .env.example .env        # on Windows: copy .env.example .env
   ```

   Then edit `backend/.env` and fill in your PostgreSQL password and a long random `JWT_SECRET`:

   | Variable | Meaning | Example |
   | --- | --- | --- |
   | `PORT` | Port the API listens on | `5000` |
   | `DB_USER` | PostgreSQL user | `postgres` |
   | `DB_HOST` | PostgreSQL host | `localhost` |
   | `DB_NAME` | Database name | `sweety_db` |
   | `DB_PASSWORD` | PostgreSQL password | _your password_ |
   | `DB_PORT` | PostgreSQL port | `5432` |
   | `JWT_SECRET` | Secret used to sign login tokens | _a long random string_ |

4. **(Optional) Load demo data:**

   ```bash
   cd backend
   npm run seed
   ```

   This creates a demo user with about two months of sample readings (re-running it resets the demo user):

   - Email: `demo@sweety.app`
   - Password: `Demo@1234`

## Running the app

Run the server and the client in two separate terminals.

**Server** (http://localhost:5000):

```bash
cd backend
npm run dev      # auto-restarts on changes (nodemon)
# or: npm start
```

**Client** (http://localhost:5173):

```bash
cd frontend
npm run dev
```

Open http://localhost:5173 and log in with the demo user, or create a new account.

The client talks to the API at `http://localhost:5000/api` by default. If your API runs somewhere else, copy `frontend/.env.example` to `frontend/.env` and change `VITE_API_URL`.

## Running the tests

### Backend

The backend has integration tests (Jest + Supertest) that run against a real PostgreSQL database.

```bash
cd backend
npm test
```

- PostgreSQL must be running and `backend/.env` must contain valid DB credentials.
- Tests use a **separate database called `sweety_test`**. It is created automatically (your PostgreSQL user needs permission to create databases) and your real data is never touched. Use `TEST_DB_NAME` to choose a different name; the name must contain the word "test".
- Tests cover registration and login, password hashing, every validation rule, the one-reading-per-slot and four-per-day limits, edit and delete, user isolation (users cannot read or change each other's data) and the date ranges and maths of all three reports.

### Frontend

The reading form and the API client are tested with Vitest and React Testing Library. No database or running server is needed.

```bash
cd frontend
npm test
```

They check the four time slots, today's date as the maximum, what is sent to the API, that the server's error messages are shown, and that an expired session returns the user to the login page.

Frontend lint: `cd frontend && npm run lint`

## API reference

All routes except register and login need the header `Authorization: Bearer <token>`.

| Method | Route | Description |
| --- | --- | --- |
| POST | `/api/auth/register` | Create an account (`name`, `email`, `password`) |
| POST | `/api/auth/login` | Log in, returns a JWT and the user |
| POST | `/api/readings` | Add a reading (`reading_date`, `time_slot`, `glucose_value`) |
| GET | `/api/readings` | List the logged-in user's readings, newest first |
| PUT | `/api/readings/:id` | Edit one of your readings |
| DELETE | `/api/readings/:id` | Delete one of your readings |
| GET | `/api/reports/daily?date=YYYY-MM-DD` | Daily report with the list of readings |
| GET | `/api/reports/month-to-date?date=YYYY-MM-DD` | 1st of the month → selected date |
| GET | `/api/reports/monthly?date=YYYY-MM-DD` | The whole month before the selected date's month |

`time_slot` is one of `morning`, `after_breakfast`, `after_lunch`, `after_dinner`.

## Validation rules

Enforced by the API (and again by database constraints), and shown as error messages in the UI:

| Rule | Error message |
| --- | --- |
| Value is required | Please enter a glucose value. |
| Value must be a whole number from 40 to 600 | Value must be between 40 and 600 mg/dl. |
| Only one reading per slot per day | You already have an After lunch reading for this date. |
| Maximum 4 readings per day | You can add only 4 readings per day. |
| Date cannot be in the future | Date cannot be in the future. |

## Notes

### Assumptions

- Time slots are stored as `morning`, `after_breakfast`, `after_lunch`, `after_dinner` and shown with friendly labels.
- "Future date" is checked against the server's local date. Dates are stored as plain calendar dates (no time or timezone), so a reading never shifts to another day.
- The "Previous month" report is the full calendar month before the month of the selected date (e.g. selected 15 Oct → 1–30 Sep). If January is selected, it covers December of the previous year.
- Month-to-date and previous-month reports also return a per-day breakdown, which is what the trend charts use.
- Editing a reading may change its date and slot, but it must still follow every rule above (for example, it cannot be moved into a slot that is already taken).
- Emails are trimmed, must look like an email address, and are compared case-insensitively. Passwords must be 8–72 characters (bcrypt ignores anything after 72 bytes). Registering does not log the user in automatically; they log in afterwards.
- Login tokens last 1 day and are kept in the browser's `localStorage`. If the API answers 401 (token missing, invalid or expired), the client clears the token and returns to the login page.
- The first slot is called "Morning (fasting)" in the UI, as in the brief.
- Reports are always calculated only from the logged-in user's own readings.

### What I would improve with more time

- Add pagination to `GET /api/readings` (`?page=1&limit=20`); it currently returns everything.
- Add `docker-compose.yml` to start PostgreSQL and the app with one command.
- Use a validation library (such as `express-validator` or `zod`) and a shared error-handling middleware instead of hand-written checks in the controllers.
- Add rate limiting on login and register, and stronger password rules (for example, checking against lists of common passwords).
- Store the token in an `httpOnly` cookie (or use refresh tokens) instead of `localStorage`.
- Let each user choose a timezone, so "today" is correct for them rather than for the server.
- Use a migration tool (for example `node-pg-migrate`) instead of a single `schema.sql` file.
- Split the frontend bundle by route to reduce its size.
- Add frontend tests for the other pages (history, reports) and an end-to-end test that runs the whole flow in a browser.
- Extra features from the brief, such as caching reports in Redis, a BullMQ reminder job, and a doctor role.
