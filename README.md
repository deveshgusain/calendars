# Calendar Appointments API (Node.js + TypeScript + Firestore)

Production-grade Express service exposing endpoints to list free slots, create events, and fetch events.

## Setup

### For New Developers
👥 **First time setting up?** See [DEVELOPMENT.md](./DEVELOPMENT.md) for complete setup guide.

### Quick Start
1. Copy `.env.example` to `.env` and fill values.
2. Install dependencies (automatically sets up code quality hooks).

```bash
npm install  # This installs Husky pre-commit hooks automatically
npm run build
npm run start
```

**Important:** This project uses automated code quality checks. Your commits will automatically be formatted and validated.

## Scripts

- `npm run dev` – start in watch mode
- `npm run build` – compile TypeScript
- `npm run start` – run compiled server
- `npm run lint` – run ESLint
- `npm run format` – run Prettier

## API

Base path: `/api/v1`

### GET /free-slots

Query: `date=YYYY-MM-DD&timezone=Area/City`

Returns available start times for the given date. Availability window is defined in `START_HOUR`, `END_HOUR`, `SLOT_DURATION_MINUTES`, interpreted in `TIMEZONE_DEFAULT` and converted to the requested `timezone` for display. Output is ISO local strings (no offset) like `2019-11-14T10:30:00` in the requested timezone.

### POST /events

Body: `{ "dateTime": ISO 8601 string (e.g., "2024-06-01T10:30:00"), "duration": number (minutes) }`

Creates an event if no conflict exists. On conflict returns HTTP 422 with error code `EVENT_CONFLICT`.

### GET /events

Query: `startDate=YYYY-MM-DD&endDate=YYYY-MM-DD`

Returns events between start and end date (inclusive). All event times are stored in UTC.

## Notes

- Validation uses Zod; errors are shaped as `{ error: { code, message, details? } }`.
- Security: Helmet, CORS, rate limiting. JSON body limit is 1mb.
- Logging: Pino-based structured logger.
