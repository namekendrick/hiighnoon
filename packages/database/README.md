# Database

Postgres via [Neon](https://neon.tech) with Prisma. Schema lives in `prisma/schema.prisma`; migrations in `prisma/migrations/`.

The schema holds better-auth's tables (`User`, `AuthAccount`, `Session`, `Verification`, `AuthRateLimit`), the hub's own rate-limit counters (`RateLimit`), the Resend suppression sink (`EmailSuppression`), and each game's own tables, named with the game's name first. iicebreaker's:

- `IicebreakerQuestion`: the questions, which `pnpm content:load` fills from the content schedules in `packages/content`. A question that rooms ask can't be deleted, so a load that would remove one fails and changes nothing.
- `IicebreakerRoom`: a room's code, its date, the moment it closes, the question it asks, its creator and its host, who starts as its creator. A room outlives both and is left without them. The `reveal*` columns hold its reveal: whether it's running, the author of the answer it shows, whether that author is revealed, and a version that moves on by one with every change to the reveal or its host. Deleting the author clears the answer it shows.
- `IicebreakerPlace`: a player's place in a room, at most one per player per room. Deleting the player or the room deletes it.
- `IicebreakerAnswer`: a player's answer in a room, belonging to their place, so there's at most one per place and none without one. It's deleted with its place, and follows it when the place moves to another player. `isHidden` marks an answer the room's creator has hidden, which is still an answer: saving it again leaves it hidden, and an answer given after its author left and rejoined starts visible, because leaving deleted the old one. `shownAt` is when the running reveal showed it, unset until then and once the reveal starts over or ends.

piicasso's:

- `PiicassoPuzzle`: the puzzles, which `pnpm content:load` fills from the content schedules in `packages/content`: each date's phrase, and its three paintings in a JSON column, each with its image URL, artist and style. A puzzle with progress can't be deleted, so a load that would remove one fails and changes nothing.
- `PiicassoProgress`: a player's progress on a puzzle, at most one per player per puzzle: the letters guessed, in order, how many of them were strikes, and when the first guess was made. Once the puzzle ends, `isSolved` says whether it was solved and `endedAt` when it ended; both are unset until then. Deleting the player deletes it.

Read-only query functions go in `src/queries/` — mutations belong in feature `server/` actions under `apps/web/features/`.

---

## Branch layout

One Neon **project**, three kinds of **branches**:

| Branch                            | Lifetime    | Parent       | Who connects                                                                                          |
| --------------------------------- | ----------- | ------------ | ----------------------------------------------------------------------------------------------------- |
| **`production`**                  | Permanent   | —            | Vercel Production (`DATABASE_URL`), GitHub Actions migrations and content loads (`DIRECT_URL` secret) |
| **`development`**                 | Permanent   | `production` | Optional hosted sandbox for one machine                                                               |
| **`preview/pr-{n}-{git-branch}`** | Per open PR | `production` | GitHub Actions injects URL into each Vercel preview deploy                                            |

```text
production
├── development          ← optional hosted sandbox for local dev
└── preview/pr-42-feat-x ← ephemeral, one per PR (deleted when PR closes)
```

Branches are isolated. Writes on one never reach another. Preview branches fork **production** (not `development`), so PR environments validate migrations against prod-shaped data — not whatever happens to be in your local sandbox.

CI/CD owns preview and production deploys (`deploymentEnabled: false` in Vercel — GitHub Actions run migrations, load content and deploy). Local commands never touch production when env is configured correctly.

---

## Local environment

Prisma CLI reads `DATABASE_URL` from **`packages/database/.env`** (`prisma.config.js` loads it via `dotenv/config`). The Next.js app, the seed and the content loader read **`apps/web/.env`**. Both files point at the same local database.

`pnpm bootstrap` writes both files for the Postgres container in `compose.yaml` (`postgresql://app:app@localhost:5432/app`, data in the `postgres-data` volume). To use a hosted sandbox instead, paste the **`development`** branch's pooled connection string (`*-pooler.*.neon.tech`) into both files and run `pnpm bootstrap --no-docker`.

The seed also reads `SEED_USER_EMAIL` from `apps/web/.env` and makes a verified registered player with that email, who signs in with an emailed code. When it is unset the seed prints a notice and seeds nothing.

Production credentials live in Vercel Production and GitHub secrets only — never in committed env files.

### Sanity check before destructive commands

Confirm the host in your env file is `localhost` or the **development** endpoint, not production:

```bash
grep DATABASE_URL packages/database/.env
```

You should **not** see the same host as Vercel Production. When in doubt, open the [Neon console](https://console.neon.tech) → **development** branch → Connection details and compare.

---

## Commands

Run from the **repo root** unless noted.

| Command                                    | Target DB                         | Purpose                                                               |
| ------------------------------------------ | --------------------------------- | --------------------------------------------------------------------- |
| `pnpm db:up`                               | local                             | Start the `compose.yaml` Postgres and wait until it is healthy        |
| `pnpm db:down`                             | local                             | Stop it, keeping its data (`docker compose down -v` deletes the data) |
| `pnpm db:migrate:dev`                      | local                             | Create + apply a migration while editing `schema.prisma`              |
| `pnpm db:migrate:deploy`                   | whatever `DATABASE_URL` points at | Apply pending migrations only (no new files) — CI uses this           |
| `pnpm db:push`                             | local                             | Push schema without a migration file — prototyping only               |
| `pnpm db:reset`                            | local                             | Wipe schema, re-push, then seed and load content                      |
| `pnpm db:seed`                             | local                             | Seed one verified login (`apps/web/scripts/seed.js`)                  |
| `pnpm content:load`                        | whatever `DATABASE_URL` points at | Load every game's content (`apps/web/scripts/load-content.js`)        |
| `pnpm generate`                            | —                                 | Regenerate the Prisma client after editing `schema.prisma`            |
| `pnpm --filter @workspace/database studio` | local                             | Prisma Studio GUI                                                     |

After editing `schema.prisma`, prefer **`db:migrate:dev`** over `db:push` so CI and production get a committed migration file.

---

## Schema change cheat sheet

### Normal feature (add/change columns, tables, indexes)

1. Confirm `packages/database/.env` → your local database.
2. Edit `prisma/schema.prisma`.
3. `pnpm db:migrate:dev` — names the migration, applies it locally, updates the dev DB.
4. Commit `schema.prisma` + new folder under `prisma/migrations/`.
5. Open a PR → CI applies every migration to a throwaway Postgres and checks the schema is in sync; the preview workflow creates a Neon branch from **production**, runs `db:migrate:deploy`, deploys preview.
6. Merge to `main` → CI runs `db:migrate:deploy` on **production**, then deploys.

Your dev DB already has the new schema after step 3. Merge does not touch your local database — no follow-up migrate needed for migrations you created locally.

### Fresh local data

1. Confirm env → your local database.
2. `pnpm db:reset` — destroys local data only, re-seeds the dev login and reloads the content.

### Pull migrations you did not write

If `main` gained migration files you don't have locally (another machine, merged on GitHub):

```bash
git pull
pnpm db:migrate:deploy   # applies pending migrations to your local database
```

### Prototype schema quickly (no migration yet)

1. Confirm env → your local database.
2. Edit `schema.prisma`.
3. `pnpm db:push` — dev only; **do not merge** until you run `db:migrate:dev` and commit the migration file.

---

## What CI does (you don't run these locally)

| Event             | Database action                                                                                                                                                                                                      |
| ----------------- | -------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| PR opened/updated | `ci.yml`: `db:migrate:deploy` against a throwaway Postgres service → `db:seed` → `content:load` → a second `content:load` must report the content already in sync → `db push` must report the schema already in sync |
| PR opened/updated | Create `preview/pr-{n}-{branch}` from **production** → `db:migrate:deploy` → `content:load` → deploy preview with branch-specific `DATABASE_URL`                                                                     |
| PR closed         | Delete preview Neon branch                                                                                                                                                                                           |
| Push to `main`    | `db:migrate:deploy` → `content:load` on **production** (both via `DIRECT_URL` secret) → `vercel deploy --prod`                                                                                                       |

---

## Safety rules

**Do**

- Point local `.env` files at the `compose.yaml` container or the **`development`** branch only.
- Use `pnpm db:migrate:dev` for schema changes you intend to ship.
- Commit migration SQL with the schema change in the same PR.
- Protect the **`production`** branch in Neon (prevents delete/reset; child branches get separate credentials).

**Don't**

- Put production `DATABASE_URL` in `packages/database/.env` or `apps/web/.env`.
- Run `pnpm db:reset`, `db:push --force-reset`, or `db:migrate:dev` against production.
- Run `db:push` for changes you plan to merge — production and preview rely on migration files.
- Manually run `db:migrate:deploy` with production credentials from your laptop.

**If you accidentally pointed local env at production**

Stop. Do not run reset, push, or migrate. Fix the env file to the local connection string immediately. If you already ran a destructive command, use Neon point-in-time restore on the production branch (Neon retains WAL history) or restore from a backup.

---

## End-to-end flow

```text
Local                          PR preview                    Production
─────                          ──────────                    ──────────

local database                 preview/pr-N-* branch         production branch
       │                              │                              │
       │  db:migrate:dev              │                              │
       │  (schema + migration file)   │                              │
       ▼                              │                              │
  dev has new schema                  │                              │
       │                              │                              │
       └──── git push / open PR ─────►│                              │
                                      │  branch from production      │
                                      │  db:migrate:deploy           │
                                      ▼                              │
                                 preview validated                   │
                                      │                              │
                                      └──── merge to main ──────────►│
                                                                     │  db:migrate:deploy
                                                                     ▼
                                                                prod has new schema
```

---

## Related code

- Prisma client: `src/client.js`
- Seed script: `apps/web/scripts/seed.js`
- Content loader: `apps/web/scripts/load-content.js`
- Workflows: `.github/workflows/ci.yml`, `deploy-preview.yml`, `deploy-production.yml`, `cleanup-preview.yml`
