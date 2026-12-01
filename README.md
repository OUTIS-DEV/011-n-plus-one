# CompileFox — N+1 Dashboard

Trailhead's team dashboard shows every active project with its owner and how many tasks are to do, in progress and done. Small teams love it. The Platform team, with 48 projects, says it has become sluggish, and it gets a little slower every time they start a new project. Nothing is wrong with the numbers on screen. Find out why the dashboard slows down as a team grows and fix it, without changing what the API returns.

This project is intentionally broken. Every response is correct; the problem is how the API gets the data.

## Requirements

- Node.js 20+
- npm
- Docker with Compose, or PostgreSQL 16

The supplied database credentials and local API are for this challenge on your own machine only. Do not reuse them for a shared or production service.

## Start locally with Docker

From this project root:

```bash
npm ci
cp .env.example .env
docker compose up -d --wait
npm run db:setup
npm run api
```

`db:setup` creates an isolated `challenge_011` schema with four teams (Research has no projects yet, Pathfinders 3, Billing 10, Platform 48), twelve people and about 400 tasks. Rerunning it resets that schema only. The API listens on `127.0.0.1:3011`.

For a local PostgreSQL installation, create a dedicated database and user for this challenge, set `DATABASE_URL` in `.env`, then run `npm run db:setup`.

Try it:

```bash
curl http://127.0.0.1:3011/api/teams
curl -i http://127.0.0.1:3011/api/teams/pathfinders/dashboard
curl http://127.0.0.1:3011/api/projects/2
```

## Incident

From the support ticket: *"Our dashboard used to be instant. Now it takes a quarter of a second or more, and it got worse after we moved the infrastructure backlog into it. The Pathfinders' dashboard is still quick."*

The API logs one line per request with the number of SQL statements it sent and the time spent in the database:

```
[HTTP] GET /api/teams/research/dashboard → 200 · 1 queries · db 3 ms · total 6 ms
[HTTP] GET /api/teams/pathfinders/dashboard → 200 · 7 queries · db 19 ms · total 22 ms
[HTTP] GET /api/teams/billing/dashboard → 200 · 21 queries · db 61 ms · total 63 ms
[HTTP] GET /api/teams/platform/dashboard → 200 · 97 queries · db 255 ms · total 264 ms
```

Measure it yourself with the API running in one terminal and, in a second terminal:

```bash
npm run load-dashboards          # every team, 5 requests each: projects, queries, median time
```

The same numbers are in each response's `X-Query-Count` and `Server-Timing` headers, so you can also see them in your browser's network tab. To see every statement, set `LOG_SQL=1` in `.env` and restart the API.

`DB_ROUND_TRIP_MS` (2 ms by default) stands in for the network hop to the managed database that production uses in another availability zone. Setting it to `0` is not a fix: every real database is a round trip away.

## API

| Method | Path | Notes |
| --- | --- | --- |
| GET | `/api/teams` | every team with its number of active projects |
| GET | `/api/teams/:slug/dashboard` | `{ team, projects, totals }`: active projects soonest due first, each with `owner` and `tasks` `{ todo, inProgress, done, total }`; `404` for an unknown team |
| GET | `/api/projects/:id` | one project in the same shape as a dashboard card |

Keep these responses exactly as they are: the same fields, order, archived projects left out, and zero counts for projects that have no tasks yet.

## Tests

```bash
npm test
```

The suite needs PostgreSQL and `DATABASE_URL` (it loads the schema and seed itself). The dashboard contract tests should pass on the starter. The query-budget tests are expected to fail until the bug is fixed: they count every statement the API sends to PostgreSQL while it builds a dashboard, and check that the number stays small and the same however many projects a team has.

## Project map

- `src/dashboard/` — the team dashboard endpoint
- `src/projects/` — project page endpoint and the project lookups it shares
- `src/teams/` — team list
- `src/database/` — connection pool, the query wrapper that counts and times statements, schema and deterministic seed
- `src/common/` — per-request query summary log and response headers
- `scripts/load-dashboards.ts` — measures every team's dashboard against the running API
- `tests/` — public dashboard contract and query-budget tests

## Hints

1. Put the teams side by side: projects, queries, time. What is the formula for the number of queries?
2. Turn on `LOG_SQL=1` and load one dashboard. Which statements repeat, and what changes between the repeats?
3. Ask the database for all the owners and all the task counts at once: one query per relation with `WHERE ... = ANY($1)` (or `IN (...)`), or a single query with `JOIN` and `GROUP BY`. Watch out for projects that have no tasks.
