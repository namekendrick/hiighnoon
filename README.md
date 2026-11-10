# hiighnoon

hiighnoon is a hub of daily games, built as a pnpm + Turborepo workspace: a Next.js app with authentication, a Postgres schema, transactional email, and CI/CD to Vercel, wired together and ready to build on. Clone it, run one command, and start on product code.

## Stack

| Concern       | Choice                                                                                                                                                    |
| ------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------- |
| App           | [Next.js](https://nextjs.org) App Router, React 19, JavaScript with JSDoc types                                                                           |
| UI            | [Tailwind CSS](https://tailwindcss.com) v4, shadcn-style components in `@workspace/ui`, light and dark themes via `next-themes`                           |
| Auth          | [better-auth](https://www.better-auth.com): guest sessions from the first visit, sign-in with a 6-digit code sent by email, database-backed rate limiting |
| Database      | Postgres through [Prisma](https://www.prisma.io) 7 with the `pg` driver adapter; Docker locally, [Neon](https://neon.tech) branches in deployment         |
| Email         | [Resend](https://resend.com), with a webhook that suppresses bounced and complained addresses                                                             |
| Live updates  | [Ably](https://ably.com) behind `@workspace/realtime`: the server publishes an event after each write, and browsers follow with tokens it issues          |
| Data fetching | [TanStack Query](https://tanstack.com/query) with a request-scoped client for server components                                                           |
| Tests         | [Vitest](https://vitest.dev) for the pure modules, and [Playwright](https://playwright.dev) driving guests through the real pages in Chromium             |
| Delivery      | GitHub Actions: CI, a Vercel preview per pull request on its own Neon branch, production deploys from `main`                                              |

## Layout

```text
apps/
  web/                 The Next.js app
packages/
  auth/                better-auth server and client
  config/              Product identity and the launch date
  content/             Every game's content schedule, one JSON file per date, and the rules that check them
  database/            Prisma schema, migrations, client, read-only queries
  email/               Resend client and the transactional emails
  eslint-config/       Shared ESLint flat configs and the guardrails: data access, Ably, colors, product name
  piicasso-generator/  The command that makes piicasso's puzzles, the only code that calls OpenAI and Vercel Blob
  react-query/         QueryClient setup for the browser and for server components
  realtime/            Ably behind a small interface: publishing and tokens on the server, a browser hook
  ui/                  Design tokens, components, brand mark, and wordmark
scripts/
  bootstrap.js         One-command local setup
compose.yaml           Local Postgres
```

Every package is private and consumed as `@workspace/<name>` through `workspace:*`.

## Getting started

Prerequisites: Node 20 or newer, pnpm 10 (`corepack enable` installs the pinned version), and Docker for the local database (Docker Desktop, OrbStack, or Colima).

```bash
pnpm bootstrap
pnpm dev
```

`pnpm bootstrap` installs dependencies, creates `apps/web/.env` and `packages/database/.env` from their examples, fills in what it can (a random `BETTER_AUTH_SECRET`, localhost URLs, a seed login), starts Postgres from `compose.yaml` and waits for it, applies the migrations, seeds one verified login, and loads every game's content. It prints the login when it finishes, and rerunning it is safe: values already in the env files stay.

Sign in at http://localhost:3000/login as `dev@example.com` (change `SEED_USER_EMAIL` in `apps/web/.env` and rerun `pnpm db:seed` for a different login). `pnpm dev` prints each sign-in code in its output, so signing in needs no email setup. Once `RESEND_API_KEY` and `EMAIL_FROM_ADDRESS` are set, the code also arrives by email. Rooms work without Ably, and update live once `ABLY_API_KEY` is set.

In Claude Code, `/setup` runs the same flow and works through anything that fails.

### Local database

`compose.yaml` runs `postgres:17` as user `app`, password `app`, database `app`, on port 5432, with data in the `postgres-data` volume. `pnpm db:up` and `pnpm db:down` start and stop it; `docker compose down -v` deletes the data. If 5432 is taken, `POSTGRES_PORT=5433 pnpm bootstrap` moves it and rewrites `DATABASE_URL`.

To use a Postgres you already have, Neon included, put its connection string in `DATABASE_URL` in both env files and run `pnpm bootstrap --no-docker`.

### By hand

The same steps, for when you want to run them yourself:

1. `pnpm install`
2. Copy `apps/web/.env.example` to `apps/web/.env` and `packages/database/.env.example` to `packages/database/.env`, then fill them in. Both `DATABASE_URL` values point at the same database.
3. `pnpm db:up`
4. `pnpm db:migrate:deploy`, `pnpm db:seed` and `pnpm content:load`
5. `pnpm dev`

### Browser tests

`pnpm test:e2e` runs the Playwright tests in `apps/web/e2e/`: players, each a guest in a browser of their own, play through the real pages in Chromium. Install the browser once:

```bash
pnpm --filter web exec playwright install chromium
```

The tests run against the production build, as players get it: they build the app and start it on port 3000, so stop `pnpm dev` first. With `CI` set, they start the build that CI has already made. A dev server won't do, because in development React adds what server components read to every page and reply, and piicasso's test would find the phrase there.

iicebreaker's tests need live updates, so they skip without `ABLY_API_KEY`, while piicasso's runs anyway. Each iicebreaker test makes two guests and piicasso's makes one, and the app makes at most 30 guests an hour for each IP, so a machine that runs the tests many times in an hour can reach the limit; `pnpm db:reset` clears it.

## Make it yours

1. **Name.** hiighnoon's name is `APP_NAME` in `packages/config/src/index.js`, the only place code spells it out: page titles, emails, the wordmark, and better-auth's app name read it, and lint fails on the name written anywhere else. The root `package.json` carries it too.
2. **Brand.** The mark is `packages/ui/src/icons/brand-mark.jsx` and the wordmark `packages/ui/src/components/wordmark.jsx`, which draws the name's "ii" through `packages/ui/src/components/ii-word.jsx`. The favicon `apps/web/app/icon.svg` and `apps/web/app/apple-icon.png` are static files drawn from the mark, holding their own colours. The palette, type and motion tokens live in `packages/ui/src/styles/globals.css`; the fonts are loaded in `apps/web/app/layout.jsx`.
3. **Model your domain.** The schema ships with better-auth's tables and `EmailSuppression`, which the Resend webhook fills. Extend it with `pnpm db:migrate:dev`.
4. **Deploy it.** Add the GitHub secrets listed under Deployment and set the runtime variables on the Vercel project.

## Environment variables

`apps/web/.env` is read by Next.js, the seed, the content loader and the puzzle generator, `packages/database/.env` by the Prisma CLI. Turborepo passes each variable through by name in `turbo.json`, so declare a new variable there first; ESLint flags undeclared ones.

| Variable                               | Used by                                                                                |
| -------------------------------------- | -------------------------------------------------------------------------------------- |
| `DATABASE_URL`                         | Prisma. `pnpm bootstrap` sets the compose URL; in deployment, the pooled Neon string   |
| `BETTER_AUTH_SECRET`                   | better-auth. At least 32 characters; `pnpm bootstrap` generates one                    |
| `BETTER_AUTH_URL`                      | better-auth's canonical origin. Vercel previews derive theirs from `VERCEL_BRANCH_URL` |
| `NEXT_PUBLIC_APP_URL`                  | The auth client's base URL during server rendering                                     |
| `RESEND_API_KEY`, `EMAIL_FROM_ADDRESS` | Outgoing email. The address is a verified Resend sender                                |
| `RESEND_WEBHOOK_SECRET`                | Verifies `POST /api/webhooks/resend`                                                   |
| `SEED_USER_EMAIL`                      | `pnpm db:seed`, which does nothing while it is unset                                   |
| `ABLY_API_KEY`                         | Live updates, server-only. Rooms work without it and update live once it is set        |
| `OPENAI_API_KEY`                       | The puzzle generator's language model and painter, on the author's machine only        |
| `BLOB_READ_WRITE_TOKEN`                | The puzzle generator's Vercel Blob store, on the author's machine only                 |

## Scripts

Run from the repo root; Turborepo fans the package-level ones out to the packages that define them.

| Script                   | What it does                                                                 |
| ------------------------ | ---------------------------------------------------------------------------- |
| `pnpm bootstrap`         | Install, env files, local Postgres, migrations, seed, content                |
| `pnpm dev`               | Next.js on port 3000                                                         |
| `pnpm build`             | Production build of every package                                            |
| `pnpm lint`              | ESLint with zero warnings allowed                                            |
| `pnpm test`              | Vitest                                                                       |
| `pnpm test:e2e`          | Playwright's browser tests in Chromium                                       |
| `pnpm content:check`     | Check every content schedule and report each game's runway, with no database |
| `pnpm content:load`      | Load every content schedule into the database; a second run changes nothing  |
| `pnpm piicasso:generate` | Make a piicasso puzzle from each phrase, on the author's machine; see below  |
| `pnpm format`            | Prettier with Tailwind class sorting                                         |
| `pnpm generate`          | Regenerate the Prisma client                                                 |
| `pnpm db:up`             | Start the compose Postgres and wait until it is healthy                      |
| `pnpm db:down`           | Stop the compose Postgres, keeping its data                                  |
| `pnpm db:migrate:dev`    | Create and apply a migration from schema changes                             |
| `pnpm db:migrate:deploy` | Apply pending migrations                                                     |
| `pnpm db:push`           | Push the schema without a migration file (prototyping)                       |
| `pnpm db:seed`           | Seed the dev login                                                           |
| `pnpm db:reset`          | Wipe the local database, push the schema, seed, load content                 |

`packages/database/README.md` covers the Neon branch layout and the migration workflow in depth.

## Making piicasso's puzzles

piicasso's puzzles are made on the author's machine, from phrases the author gives or the language model suggests, by `pnpm piicasso:generate`. It needs `OPENAI_API_KEY` and `BLOB_READ_WRITE_TOKEN` in `apps/web/.env`, and every puzzle it makes costs money.

```bash
pnpm piicasso:generate "Time flies" "Break the ice"
pnpm piicasso:generate --file phrases.txt   # one phrase per line
pnpm piicasso:generate --count 7            # seven phrases the language model suggests
```

With `--count`, GPT-6.1 Sol suggests the phrases: familiar English idioms, sayings, proverbs and everyday expressions that a painting can show, two to five words long, fit for a workplace, and none already scheduled. Each suggestion is checked like a phrase of the author's, and one that's refused is replaced by asking again, up to three requests in all. If the suggestions still fall short, nothing is made.

Each phrase becomes one puzzle, in the order given, on the dates after the schedule's last. GPT-6.1 Sol writes an image prompt for each of the puzzle's three paintings, each in a different artist's style and taking the phrase literally, loosely or as a metaphor, and GPT Image 2.6 Sunburst paints them. The paintings go to the Blob store under random names, and the puzzle becomes its date's file in `packages/content/schedules/piicasso/`. `--language-model`, `--image-model` and `--image-quality` trade cost for quality, and `--help` lists the defaults.

GPT-6.1 Sol checks every painting for writing, such as letters, numbers or a signature, before any is uploaded. A painting with writing is made again from the same image prompt, up to three tries in all, and writing on the third fails the puzzle.

Nothing is made while a key is missing, piicasso's schedule has problems, or a phrase breaks the rules for a playable phrase, is already scheduled or is given twice, ignoring case and punctuation. A puzzle that fails leaves no file, and its paintings are deleted. The run stops there, keeping the puzzles before it, and running it again carries on from the next free date.

A run that makes a puzzle ends by writing a review page, which its summary links to. It shows each puzzle's date and phrase, and each painting, loaded from Blob, with its artist, style, take and image prompt. Each run's page is a file of its own in `packages/piicasso-generator/reviews/`, which git ignores, and stays until you delete it. Keep the pages: they're the only record of each painting's take and image prompt.

### Re-making a puzzle

A puzzle that disappoints can be re-made, whole or one painting at a time, until its date starts anywhere:

```bash
pnpm piicasso:generate --remake 2027-02-01                  # keeps its phrase
pnpm piicasso:generate --remake 2027-02-01 "Break the ice"  # gives it a new one
pnpm piicasso:generate --remake 2027-02-01 --painting 2 --take metaphor
```

A whole re-make gives the puzzle three new paintings, in artists' styles it didn't use, with new takes. A new phrase is checked like any of yours, and the phrase it replaces doesn't count as a repeat. Re-making one painting keeps the phrase and the other two paintings, and makes it in an artist's style that none of the three used, with the take you name: `literal`, `loose` or `metaphor`. The schedule doesn't keep takes, so find the painting's on the review page of the run that made it.

The puzzle's file is rewritten in place once the new puzzle passes the content check's rules, and the re-make ends with a review page like any run. The old paintings stay on Blob, because a deploy may already show them. A re-make that fails leaves the file as it was and deletes the paintings it uploaded. A date that has started anywhere, or has no puzzle, is refused before anything is made.

After a run:

1. Review it on its page.
2. Re-make what disappoints.
3. Run `pnpm content:check`.
4. Open a pull request with the schedule's changes.

Run the generator whenever the content check warns that piicasso's runway is short.

## Conventions

- **Features** live in `apps/web/features/<feature>/` with `components/`, `api/` (TanStack Query hooks around Server Actions), `schemas/` (Zod), `server/` (Server Actions and other writes), and `lib/` (pure helpers with colocated `*.test.js`).
- **Reads** go through `@workspace/database/queries/*`, which ESLint keeps free of mutations. **Writes** live in feature `server/` code. Importing the Prisma client anywhere else is a lint error (`packages/eslint-config/guardrails.js`).
- **Live updates** go through `@workspace/realtime`: a write lands in Postgres, then the server publishes an event that browsers apply. Importing Ably's SDK anywhere else is a lint error.
- **Server Actions** return `{ status, message, data? }`; `invalidFields` in `apps/web/lib/action-response.js` maps Zod errors into that shape.
- **Route access** is declared in `apps/web/constants/routes.js` and enforced by `apps/web/proxy.js`. Everything not listed as public or auth is protected.

## Deployment

The Vercel project has Git deployments disabled (`apps/web/vercel.json`); GitHub Actions build and deploy.

| Workflow                | Trigger                     | What it does                                                                                                                                                                                                                                          |
| ----------------------- | --------------------------- | ----------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `ci.yml`                | Every PR and push to `main` | Lint, test, check content, apply migrations to a throwaway Postgres, seed, load content, check a second load changes nothing, check the schema is in sync, build, run the browser tests against the build and keep Playwright's report when they fail |
| `deploy-preview.yml`    | PR opened or updated        | Branch Neon from `production`, migrate, load content, build, deploy a Vercel preview, comment the URLs on the PR                                                                                                                                      |
| `cleanup-preview.yml`   | PR closed                   | Delete the PR's Neon branch                                                                                                                                                                                                                           |
| `deploy-production.yml` | Push to `main`              | Migrate production and load its content over `DIRECT_URL`, then `vercel deploy --prod`                                                                                                                                                                |

Repository secrets: `VERCEL_TOKEN`, `VERCEL_ORG_ID`, `VERCEL_PROJECT_ID`, `NEON_API_KEY`, `NEON_PROJECT_ID`, `PG_USERNAME`, `PG_DATABASE`, `DIRECT_URL`, and `ABLY_TEST_API_KEY`, the key of an Ably app kept for CI's browser tests so that they never touch production's; without it, as on pull requests from forks, iicebreaker's skip while piicasso's runs. Runtime variables live on the Vercel project; `vercel pull` fetches them during the workflow. `ABLY_API_KEY` goes there for Preview and Production, with production on an Ably app of its own.
