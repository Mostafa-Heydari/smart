**Smart Meeting Room Manager — Zero-to-Hero Beginner Guide**

- **Purpose**: Walk a new operator (buyer) from zero to a working local or Docker-deployed system.
- **Estimated time**: 20–45 minutes (Docker) or 30–90 minutes (local, depending on PostgreSQL setup).

**Prerequisites**:
- Recommended: Docker Desktop (Windows/Mac) with WSL2 on Windows; Docker Compose v1 or v2.
- Alternatively: Node.js 18+, npm, and PostgreSQL 12+ installed locally (Windows service or Docker Postgres).
- PowerShell (Windows) or bash (macOS/Linux) for scripts.

**Files included (important)**:
- `README.md` — main project overview.
- `START_QUICK.md` — short quick-start (Docker recommended).
- `DOCKER_SETUP.md` — Docker instructions and compose usage.
- `DEPLOYMENT_LOCAL.md` — local (non-Docker) setup instructions.
- `bootstrap.ps1` / `bootstrap.sh` — interactive bootstrap helper.
- `scripts/cleanup_for_delivery.ps1` — safe cleanup mover (run if you want to reduce docs visible to buyer).
- `scripts/create_delivery_zip.ps1` — make a zip package of repo for handoff.

**Recommended (fast) — Docker method (ideal for buyer)**:
1. Install Docker Desktop and start it.
2. From project root, run (PowerShell):
   - `.ootstrap.ps1` and choose the Docker option, or
   - `docker compose up --build -d` (compose file is included).
3. Wait for services: backend on port 5000, frontend on port 3000, Postgres on port 5432 (internal).
4. Verify:
   - Backend health: `curl http://localhost:5000/health` or open `http://localhost:5000/api/health`.
   - Frontend: open `http://localhost:3000`.
5. Admin credentials: see `database/005_init_data.sql` (admin account seeded). Change password and secrets ASAP.

**Local method (no Docker)**:
1. Ensure PostgreSQL is installed and running. Create DB `smart_room_manager` and a DB user with access. Use `database/001_initial_schema.sql` to create schema (or run migrations).
2. Create `.env` files in `backend/` and set `DATABASE_URL`, `JWT_SECRET`, `SMTP_...` values.
3. In `backend/`: `npm install` then `npm run build` then `npm start` (or `npm run dev` for development).
4. In project root: `npm install` (frontend) then `npm run build` or `npm run dev`.

**How to change secrets / admin password**:
- `JWT_SECRET` in backend `.env` — set to a secure random string.
- To change admin password: (a) use provided admin UI -> Admin Management -> change password, or (b) run SQL update on `users` table with a bcrypt hash.

**Packaging for handoff (what I recommend to produce the final artifact)**:
- Run `scripts/cleanup_for_delivery.ps1 -WhatIfMode` first to preview moves.
- If satisfied, run `scripts/cleanup_for_delivery.ps1` to archive non-essential docs to `archived_docs_removed_for_delivery` (safe: moved, not deleted).
- Then run `scripts/create_delivery_zip.ps1` (example):
  - `powershell -ExecutionPolicy Bypass -File .\scripts\create_delivery_zip.ps1 -OutFile ..\smart-meeting-room-delivery.zip`
- Deliver the zip to buyer.

**Troubleshooting**:
- Docker daemon not running: start Docker Desktop and retry `docker compose up`.
- Port conflicts: stop services using ports 3000/5000/5432 or change port mappings in `docker-compose.yml`.
- Mail sending fails: check `SMTP_*` environment variables in backend; use a transactional email service or local SMTP test harness for tests.

**Backup & restore**:
- To backup DB: `pg_dump -U <user> -h <host> -F c smart_room_manager > backup.dump`.
- To restore: `pg_restore -U <user> -h <host> -d smart_room_manager backup.dump`.

**Next recommended steps for buyer**:
1. Run Docker deployment and verify services.
2. Change `JWT_SECRET` and admin password.
3. Configure SMTP and test forgot-password flow.
4. Provide a small runbook with credentials and maintenance steps.

If you want, I can now:
- Run the cleanup (move) here in the repo (I will run the `scripts/cleanup_for_delivery.ps1` for you).  
- Create the zip package here (I will run `scripts/create_delivery_zip.ps1`).  
Tell me which of these to run now (or say "Proceed with cleanup and create zip").
