# Campus Study Rooms

CSC337 Lab Final. Muhammad Abdullah, FA23-BCS-052.

Variant: 2 mod 4 = **2** (resource: study room, booking: time slot, 409 when slots overlap).

- Live site: https://campus-resource-booking-theta.vercel.app
- Live health check: https://campus-resource-booking-theta.vercel.app/api/health
- Live API: https://campus-booking-api.vercel.app/api/v1/resources

| Part | Where |
|---|---|
| Next.js 15 frontend (TypeScript, Tailwind CSS, NextAuth, TanStack Query) | project root |
| Booking API (Express) that implements the exam's API table | `booking-api/` |
| Rendering strategy per page | `DECISIONS.md` |
| Test output, logs, health check and page screenshots | `evidence/` (live site: `evidence/live/`) |

## Run locally

Needs Node.js 20 or later, and Google Chrome for the end-to-end tests.

```bash
npm install && npm --prefix booking-api install
cp .env.example .env.local   # then set NEXTAUTH_SECRET
npm run dev:api              # terminal 1, http://localhost:4000
npm run dev                  # terminal 2, http://localhost:3000
```

Test users: `student1` / `pass1234` and `staff1` / `pass1234`.

If port 3000 is busy, run `npm run dev -- -p 3001` and set `NEXTAUTH_URL=http://localhost:3001`.

## Environment variables

| Name | Required | Purpose |
|---|---|---|
| `API_BASE_URL` | yes | Origin of the booking API, without `/api/v1` |
| `NEXTAUTH_SECRET` | yes | Encrypts the session cookie |
| `NEXTAUTH_URL` | local only | Vercel sets it |
| `LOG_LEVEL` | no | pino level, default `info` |

`booking-api` needs `JWT_SECRET` in production.

## Commands

| Command | What it does |
|---|---|
| `npm test` | Component and Route Handler tests (Jest, React Testing Library) |
| `npm run test:e2e` | Builds, starts both servers on ports 3100 and 4100, and runs Playwright |
| `npm run test:api` | Tests of the booking API |
| `npm run lint`, `npm run typecheck` | Static checks |
| `npm run evidence` | Recreates `evidence/` from real runs (run `npm run build` first) |

## Deploy to Vercel

Deploy the API first, because the frontend needs its URL.

1. API: create a Vercel project with root directory `booking-api` and set `JWT_SECRET`.
2. Frontend: create a second project from the repository root. Set `API_BASE_URL` and `NEXTAUTH_SECRET` in Settings, Environment Variables.
3. Open `/api/health` on the live site. It should return 200 with `"api": "up"`.

If your midterm API is already deployed and follows the same contract, skip step 1 and use its URL.

## Known limits

- The booking API keeps data in memory. Bookings disappear when it restarts, and serverless instances do not share them. Replace `booking-api/src/store.js` with a database for real use.
- `GET /api/v1/bookings` (staff only) is an addition to the exam's API table. Staff need a list before they can change a status. An API without it still works, except for the `/staff` page.
