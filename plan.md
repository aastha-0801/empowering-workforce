# Empowering Workforce 2.0 — implementation plan

## Goal and boundaries

Extend the existing React + Vite + JavaScript and Express + Prisma + MySQL application without rebuilding the frontend or removing its pages, APIs, models, or contributor credits. Add email/password registration and login using bcrypt password hashes and short-lived JWTs held only in an HTTP-only cookie. Add authenticated profile and user-skill CRUD, and make Skill Gap Analysis use the signed-in user's persisted skills. Do not put passwords, JWT signing secrets, or raw JWTs in frontend code/storage or API responses. Keep sample APIs and their explicit labels for signed-out demo use. This phase does not add email verification, password reset, OAuth, roles, resume upload, or ML.

## Structure

- `frontend/`: existing Vite React app, components, styles, static route manifest, Vite `/api` proxy, account screens, auth state, and profile forms.
- `backend/`: Express app, existing routes, auth/JWT middleware, profile and skill routes, Prisma client, deterministic sample fixtures, comparison logic, migrations, seed tooling, and Node test suite.
- Root `package.json` and `pnpm-workspace.yaml`: workspace scripts and package-manager configuration to run/test both applications while preserving the pnpm 10 build-script allowlist.
- `README.md`, `TODO.md`, and `.env.example`: updated setup, scope limitations, and safe placeholder database configuration. No real secrets are committed.

## API and comparison behavior

Preserve `GET /api/health`, job, user-skill, and skill-gap endpoints. Add `POST /api/auth/register`, `POST /api/auth/login`, `POST /api/auth/logout`, `GET /api/auth/me`, `GET/PATCH /api/profile`, and `POST/PATCH/DELETE /api/profile/skills`. Normalize and validate email and profile inputs, hash passwords with bcrypt, sign JWTs with an environment-only secret, and authorize profile/skill changes from the verified token subject rather than a client-supplied user ID. Keep error messages safe and duplicate/invalid credentials unambiguous. The existing exact-name comparison remains rule-based; authenticated analysis uses the server-derived user ID and saved skill relations, while sample mode remains available for the existing tests/demo.

## Frontend integration

Preserve the current app and visual language. Add login/register routes and replace the sample-only profile placeholder with a signed-in profile form and skill CRUD UI; signed-out users see clear navigation to login/register. Add authenticated-session hydration without storing JWTs in JavaScript-readable storage. Keep the Skill Gap role selector and sample behavior, but switch to the signed-in user's profile and saved skills when authenticated.

## Data and database scope

Preserve the existing `User`, `Skill`, `Job`, `LearningResource`, and join models. Add nullable `passwordHash`, `phone`, `location`, and `careerInterests` fields to `User` so existing sample rows remain valid, and create a new additive Prisma migration rather than rewriting the committed initial migration. Require registration to supply a valid email and password; old users without a password hash cannot log in until they register through the account flow. Use the existing `UserSkill` relation for per-user skill CRUD, never delete a shared `Skill` row when a user removes a skill. Load `DATABASE_URL` and `APP_JWT_SECRET` only from the local backend environment; keep examples placeholder-only. Do not run a schema migration without verifying the selected database; report whether the actual MySQL connection/migration were tested in this environment.

## Validation and delivery

Test registration/login hashing, cookie/JWT verification, validation, profile authorization, skill CRUD, and authenticated skill-gap analysis using the Node test runner and an injected fake Prisma client; preserve the earlier API test suite and build the existing frontend. Validate/generate the Prisma client and check the additive migration. Do not claim the user's real MySQL migration or end-to-end account persistence succeeded unless a live connection and migration are actually verified. Preserve all existing app behavior outside the requested account/profile additions.

## Design

Reuse the existing quiet, responsive, green-and-mint academic prototype design: maintain the current spacing, typography, cards, and accessible evidence-first language. Backend status and errors should use the existing notice/alert treatment rather than introducing an unrelated visual style. Brand essence remains a transparent, beginner-friendly career-planning research prototype for Indian youth; sample data is never presented as real-world user or job data.
