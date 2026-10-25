---
name: setup
description: "Set up this repository after a clone so pnpm dev works. Installs dependencies, creates env files, starts Postgres in Docker, applies migrations, and seeds a login. Use when the user asks to set up, bootstrap, initialize, or get the project running locally."
---

# Setup

`pnpm bootstrap` does the whole job and is safe to rerun. Run it, then read its output: every failure it reports names the fix.

```bash
pnpm bootstrap
```

It runs, in order: `pnpm install`; creates `apps/web/.env` and `packages/database/.env` from their `.env.example` files when missing and fills empty values (a random `BETTER_AUTH_SECRET`, localhost URLs, the compose Postgres `DATABASE_URL`, the seed login `dev@example.com`); `pnpm db:up` (Postgres 17 from `compose.yaml`, waits until healthy); `pnpm db:migrate:deploy`; `pnpm db:seed`; `pnpm content:load`. Values already present in the env files are kept.

## If it stops

- **Docker missing or not running.** Ask which the user prefers, then continue.
  - Docker Desktop: `brew install --cask docker`, open Docker.app once so it finishes installing, then rerun `pnpm bootstrap`. OrbStack and Colima (`brew install colima docker docker-compose && colima start`) work too.
  - Homebrew Postgres, no Docker:

    ```bash
    brew install postgresql@17 && brew services start postgresql@17
    "$(brew --prefix postgresql@17)/bin/psql" postgres -c "CREATE ROLE app LOGIN PASSWORD 'app' CREATEDB;" -c "CREATE DATABASE app OWNER app;"
    ```

    Then set `DATABASE_URL=postgresql://app:app@localhost:5432/app` in both env files and run `pnpm bootstrap --no-docker`.

  - A database that already exists (Neon or any host): put its connection string in `DATABASE_URL` in both env files, then `pnpm bootstrap --no-docker`.

- **Port 5432 taken.** `POSTGRES_PORT=5433 pnpm bootstrap`. The script rewrites the local `DATABASE_URL` for the new port.
- **Migrations fail on a reused container.** The `postgres-data` volume may hold a schema from another project. `docker compose down -v` deletes that data, so confirm with the user first, then rerun.
- **Seed fails.** Read the error; the seed upserts, so rerunning after the fix is safe. `pnpm db:reset` wipes and reseeds and needs the user's go-ahead.
- **Loading content fails.** It names each problem in the schedules' files, and `pnpm content:check` checks them without a database. Show the problems to the user, who owns the content, then rerun once they are fixed.

Never change a value the user already set in an env file, and never commit env files; they are gitignored.

## When it finishes

Tell the user to run `pnpm dev`, open http://localhost:3000/login, and sign in with the seed email the script printed (also in `apps/web/.env`). The sign-in code appears in the `pnpm dev` output, and also arrives by email once `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` are set. Rooms update live once `ABLY_API_KEY` is set.

In a directory freshly copied from the template, the first Claude Code session may ask to approve the `linear-personal` server from `.mcp.json`; approving it is the only step. Its Linear sign-in is shared through `~/.mcp-auth/linear-personal`, and the Linear project for the new folder is created by the first issue write (see `docs/agents/issue-tracker.md`).
