# Empowering Workforce 2.0

An academic project prototype for **“A Machine Learning Framework for Predicting Skill-Job Mismatch and Recommending Personalised Reskilling Pathways for Indian Youth.”** The app now has a React + Vite frontend and an initial Node.js + Express backend. The Skill Gap Analysis page requests sample jobs, sample profile evidence, and rule-based comparisons from the API.

## Contributors

- Aastha Bounthiyal
- Divyanshi Rawat

## Project structure

- `frontend/` — React, Vite, JavaScript/JSX, styles, and the static route manifest.
- `backend/` — Express API, Prisma/MySQL integration, marked sample records, deterministic comparison logic, tests, and migrations.
- Root package/workspace files — pnpm commands and shared workspace setup.

The frontend design and the other pages are retained. Only Skill Gap Analysis is connected to the API in this initial backend phase.

## Requirements and setup in VS Code

Install Node.js 20 or newer and VS Code. The project pins pnpm 10.12.1 so its existing lockfile stays consistent. Open the project root (the folder containing this README) in VS Code, choose **Terminal → New Terminal**, and run:

```sh
corepack pnpm install
corepack pnpm dev:all
```

Open `http://localhost:3000`. Vite serves the frontend and forwards `/api` requests to the Express development server on port `4001`. Stop both servers with `Ctrl+C`.

### Connect your local MySQL 8.0 database (Windows)

The cloud workspace cannot reach a MySQL server running on your laptop. Configure and verify this connection locally; do not send or commit the password.

1. In MySQL Workbench, confirm the MySQL Server 8.0 service is running and that the `empowering_workforce` database exists. Create a dedicated application account in **Server → Users and Privileges** instead of using `root`. Limit its host to `127.0.0.1` and grant privileges only for the `empowering_workforce` schema. The first migration needs permission to create tables, indexes, and foreign keys; do not grant global/server administration privileges.
2. From the project root in PowerShell, copy the placeholder file and edit the local copy:

   ```powershell
   Copy-Item .env.example backend/.env
   notepad backend/.env
   ```

   Set `DATABASE_URL` to `mysql://<local-user>:<URL-encoded-password>@127.0.0.1:3306/empowering_workforce`. Keep `backend/.env` private and untracked. Passwords containing URL-reserved characters must be URL-encoded (for example, `@` becomes `%40`).
3. Install dependencies, validate/generate the client, then run the database connection check. Continue only if it prints that the MySQL connection was verified:

   ```powershell
   corepack pnpm install
   corepack pnpm --filter backend db:validate
   corepack pnpm --filter backend db:generate
   corepack pnpm --filter backend db:check
   ```

4. If `db:check` succeeds and the schema is empty (the initial migration creates tables), apply the committed migration and add the explicitly marked example records:

   ```powershell
   corepack pnpm --filter backend db:migrate
   corepack pnpm --filter backend db:seed
   ```

   The preflight verifies that MySQL selected the exact `empowering_workforce` database; the migration command repeats that check before it invokes Prisma. The sample seed only creates missing records and does not update or delete existing rows. If Workbench shows existing application tables, stop before migrating and inspect the schema first.

Once configured, `corepack pnpm dev:all` runs the API in database mode; without `backend/.env`, the API remains in-memory sample mode. Do not use a laptop `localhost` URL from the hosted/cloud workspace.

To run one part independently, use `corepack pnpm --filter frontend dev` for the frontend or `corepack pnpm --filter backend dev` for the API. Build the frontend with `corepack pnpm --filter frontend build`. Run API tests with `corepack pnpm --filter backend test`. `corepack pnpm test` runs the API tests and frontend production build.

## Initial API

- `GET /api/health` — process health and whether a configured MySQL connection responds.
- `GET /api/jobs` — jobs and required skills from MySQL when configured; otherwise marked sample listings.
- `GET /api/jobs/:jobId` — one database or sample listing.
- `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me` — account session endpoints. Registration accepts `displayName`, `email`, and a 12–128 character password; passwords are bcrypt-hashed. The JWT is stored in an HttpOnly cookie, not frontend storage.
- `GET /api/profile`, `PATCH /api/profile` — authenticated current-user profile read/update.
- `POST /api/profile/skills`, `PATCH /api/profile/skills/:skillId`, `DELETE /api/profile/skills/:skillId` — authenticated skill evidence CRUD; ownership is checked and shared catalogue skills are retained.
- `GET /api/users/:userId/skills` — sample data while unauthenticated in sample mode; database-backed reads require the matching authenticated user.
- `POST /api/skill-gaps/analyze` — in sample mode send `userId` and `jobId`; with MySQL enabled, authenticate and send `jobId` only (the server derives the user from the JWT).

Example request body:

```json
{"userId":"sample-user-1","jobId":"job-analyst"}
```

The analysis trims skill names and compares them case-insensitively for exact text equality. It reports which required skill names are also listed in the profile, which have no profile evidence, and a simple coverage percentage. **This is a transparent rule-based comparison, not machine learning, a probability, a measure of ability, or a hiring recommendation.** Unlisted evidence does not prove a person lacks that skill. Without a configured database, data is illustrative in-memory sample data and resets when the server restarts.

## Database and ML status

`backend/prisma/schema.prisma` uses the MySQL provider and preserves the `User`, `Skill`, `Job`, `LearningResource`, and relationship models. `.env.example` contains only a placeholder MySQL URL. When `DATABASE_URL` is configured, Express uses Prisma for jobs, user skills, skill-gap analysis, and database health; analysis remains rule-based. Without a configured database, endpoints retain clearly marked in-memory examples. The seed command creates only missing example rows.

The existing initial MySQL migration is preserved; an additive account/profile migration is prepared under `backend/prisma/migrations/`. **This cloud workspace has no `DATABASE_URL` and cannot access the MySQL server on the user's Windows laptop. No real connection check or migration has been run here.** Run `db:check` and then `db:migrate` on the laptop. Until those commands succeed, database connectivity and migration are not confirmed.

Authentication and persistent account/profile routes are implemented in the code, but their MySQL persistence is not confirmed until the additive migration is run against the intended database. There is no trained ML model, dataset pipeline, resume parsing, live job feed, or verified learning-resource feed. Similarity/ML exploration remains future work; no predictive output is shown.

## Safe environment configuration

Copy `.env.example` to `backend/.env` only on your own machine. Replace the MySQL URL and generate a random `APP_JWT_SECRET` locally (at least 32 characters); do not paste either value in chat or commit them. For local HTTP use `COOKIE_SECURE=false` and `COOKIE_SAME_SITE=lax`; for HTTPS Preview/production set `COOKIE_SECURE=true` and `COOKIE_SAME_SITE=none` as the preview is cross-site embedded. `.env` files are ignored by Git. The sample API works without MySQL, but account features require the database and current migrations.

## Validation performed

The backend tests use Node’s built-in test runner, an ephemeral local HTTP port, and a fake Prisma client to check database-mode request handling without pretending a live database is available. The Vite production build checks the frontend independently. Prisma schema validation and client generation do not establish a database connection. The actual Windows MySQL connection check and migration remain pending until run locally.

## Deployment boundary

The current build recipe builds only the static React frontend. It does not package or host the Express API, connect a production database, or route production `/api` requests. This iteration has not been published; production deployment needs separate server/API routing and database configuration.

The prior project folder and deployed site `https://worknext.ai.studio` are not modified. This code preserves contributor credits and does not claim a trained ML model or operational database.
