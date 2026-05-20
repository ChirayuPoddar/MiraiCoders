# Mirai CodeTrack

Mirai CodeTrack is a production-style Express, MongoDB, and EJS web app for colleges to track student coding performance across LeetCode and Codeforces.

## Features

- Session authentication with bcrypt password hashing and cookie-backed persistent login
- Role-based access control for Admin and Student dashboards
- Student CRUD, search, branch/year filters, activation state, and manual API sync
- Leaderboard, peer comparison, reports, contest analytics, streaks, goals, and activity heatmap
- Codeforces official API integration and LeetCode GraphQL integration with normalized live data
- Six-hour API caching, background synchronization, manual sync, and visible fallback status labels
- Chart.js dashboards with line, bar, radar, doughnut, and contest charts
- Modern responsive custom CSS with dark mode support

## Setup

```bash
npm install
cp .env.example .env
npm run seed
npm run dev
```

Open `http://localhost:3000`.

## Environment

```env
PORT=3000
MONGO_URI=mongodb://127.0.0.1:27017/mirai_codetrack
SESSION_SECRET=replace-with-a-long-random-secret
NODE_ENV=development
APP_URL=http://localhost:3000
```

MongoDB must be running locally, or `MONGO_URI` must point to a reachable MongoDB Atlas/local database.

## Sample Credentials

- Admin: `admin@mirai.edu` / `admin123`
- Admin: `faculty@mirai.edu` / `admin123`
- Student: `aarav.sharma@mirai.edu` / `student123`

## API Notes

- Codeforces uses official anonymous endpoints: `user.info`, `user.rating`, `user.status`, and `contest.list`.
- Codeforces limits anonymous API calls to one request every two seconds. Mirai CodeTrack throttles Codeforces calls and performs profile syncs sequentially.
- LeetCode uses the public GraphQL endpoint for solved stats, difficulty counts, contest ranking, contest history, submission calendar, recent submissions, badges, and skill tags.
- Successful responses are normalized into `StudentProfile` and marked with `syncStatus.*.source = live`.
- In-memory API cache uses `node-cache` with a six-hour TTL. Cached responses are marked as `cache`.
- If a live API fails because of downtime, rate limits, or a temporary network issue, the app uses only previously trusted synced profile data and labels it `Using cached/fallback data`.
- If a handle is invalid and no trusted cache exists, the app stores zeroed stats with a fallback warning instead of generating fake values.

## Synchronization

- Automatic sync runs every six hours through `utils/syncScheduler.js` using `node-cron`.
- Admins can sync one student from the Students page or all students from Settings.
- Students can sync their own profile from the dashboard.
- Updating profile handles validates LeetCode and Codeforces first, then saves and syncs only when the handles resolve.
- `lastSyncedAt` and per-platform sync status are displayed in dashboards and reports.

## Leaderboard Formula

```text
score =
(leetcodeSolved * 2)
+ (codeforcesRating * 1.5)
+ (contestParticipation * 25)
+ (streak * 10)
```

## Folder Structure

```text
config/          MongoDB and session configuration
controllers/     Request handlers
middleware/      Auth, role, session, and error middleware
models/          Mongoose schemas
routes/          Express route modules
services/        LeetCode, Codeforces, and analytics services
utils/           Reports, ranking, and formatting helpers
seed/            Demo database seed script
public/          CSS, browser JavaScript, image, and icon assets
views/           EJS templates and partials
```

## Scripts

- `npm start` runs the server with Node.
- `npm run dev` runs the server with Nodemon.
- `npm run seed` resets and seeds the database.
