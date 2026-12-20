# Empowering Workforce 2.0 outcomes

## Existing frontend

- [x] Dashboard: present the candidate’s career workspace and clearly marked sample summaries.
- [x] Resume Analysis: provide the resume-analysis interface without implying files are uploaded or analyzed unless implemented.
- [x] Job Explorer: show clearly labeled sample opportunities and job-discovery controls.
- [x] Skill Gap Analysis: organize target-role requirements and candidate evidence while distinguishing missing evidence from confirmed skill gaps.
- [x] Skill-Job Mismatch Prediction: provide a clearly identified framework-preview section; do not display invented predictions or claim a trained model exists.
- [x] Personalised Learning Pathways: present sample learning-resource concepts tied to identified gaps, labeled as illustrative.
- [x] User Profile: provide the candidate profile interface and career preferences.
- [x] Saved Jobs: provide the saved-opportunities interface and clearly communicate that sample data is not persistent.
- [x] Preserve the existing React + Vite frontend, visual design, and contributor credits for Aastha Bounthiyal and Divyanshi Rawat while organizing the frontend and backend in separate folders.

## Initial backend development

- [x] Set up a Node.js + Express backend using JavaScript.
- [x] Create REST API endpoints for sample jobs, sample user skills, and skill-gap analysis.
- [x] Implement working skill-gap analysis using transparent, deterministic, rule-based comparison; explain the comparison and do not describe it as ML or ability assessment.
- [x] Define Prisma data models for users, skills, jobs, and learning resources; this schema has since been switched from PostgreSQL to MySQL without removing its model relationships.
- [x] Connect the frontend Skill Gap Analysis page to the backend API, including loading, error, and sample-data states.
- [x] Add appropriate request validation, not-found handling, and safe JSON errors; use clearly identified sample data where necessary.
- [x] Test the frontend independently, the backend independently, and the frontend-to-backend integration together.
- [x] Document implemented features, verification performed, run/setup instructions, and remaining work. Do not claim database or ML functionality is fully implemented unless it actually is.

## MySQL 8.0 integration

- [x] Change the Prisma datasource to MySQL while preserving `User`, `Skill`, `Job`, `LearningResource`, and their relationship models; validate the schema and generate Prisma Client with a placeholder URL.
- [x] Add dotenv loading for `backend/.env`, update `.env.example` with a placeholder MySQL URL, and ensure the real password is never hardcoded, requested in chat, or committed.
- [x] Use Prisma-backed persistence for existing job, user-skill, and skill-gap API routes when a database is configured; preserve clearly labeled sample mode for tests and environments without a configured database, and return safe JSON database errors.
- [x] Prepare an initial migration from the schema, add a create-only sample-data seed command, and document database setup, local connectivity verification, and migration instructions for the user's Windows laptop.
- [ ] On the user's laptop, create `backend/.env` with local credentials, confirm the connection selects `empowering_workforce`, then run the guarded initial migration and seed; until the user confirms these succeed, live database connectivity, migration, and persisted API behavior remain unverified.
- [x] Preserve the frontend, API response behavior, existing project structure, and contributor credits; all 13 backend tests, the frontend production build, schema validation/client generation, and direct Express/Vite-proxy sample API checks pass without claiming a live MySQL test.

## Registration, login, and profile management

- [x] Extend the existing Prisma `User` model and MySQL schema additively for account credentials and profile fields; keep the existing models, records, relationships, and initial migration intact, and create a new migration for the additions. (Schema validates and new migration created; not applied to live DB.)
- [x] Add validated registration and login endpoints using bcrypt password hashes and signed JWT authentication; never store plaintext passwords or expose password hashes, JWT signing secrets, or raw tokens to frontend code/API responses. (Covered by API tests using fake Prisma.)
- [x] Add authenticated current-user, profile read/update, and skill create/edit/delete endpoints; derive ownership from the verified JWT subject, not a client-provided user ID, and never delete shared skill catalogue rows when removing a user's link. (Covered by API tests using fake Prisma.)
- [x] Connect registration/login screens and the existing profile page to the backend; show current profile information, editable profile fields and skill CRUD, and keep the JWT in an HTTP-only cookie rather than localStorage/sessionStorage. (Frontend production build succeeds.)
- [x] Update Skill Gap Analysis to use the authenticated user's saved profile skills when signed in while preserving the existing sample flow and exact-name comparison for signed-out/demo use. (Backend analysis tested; frontend build succeeds.)
- [x] Preserve existing APIs, frontend pages, contributors, and the previous test suite; add backend tests for password hashing, auth cookies/JWT, validation, authorization, profile/skill persistence calls, and real-user skill-gap flow; run all backend tests and the frontend build. (19 backend tests pass; Vite build succeeds.)
- [ ] Verify the new migration against the user's actual MySQL database before claiming persistent account/profile functionality; if the database is not reachable in this workspace, provide safe local migration steps and report the limitation.
