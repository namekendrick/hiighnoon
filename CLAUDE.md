# CLAUDE.md

pnpm + Turborepo workspace: `apps/web` (Next.js App Router, JavaScript with JSDoc) and `packages/*`, consumed as `@workspace/<name>`. `README.md` covers setup, environment variables, and deployment; `packages/database/README.md` covers the database workflow.

Commits follow `type(scope): subject` (`feat(iicebreaker): …`, `refactor(auth): …`, `docs(agents): …`).

## Commands

- `pnpm lint`, `pnpm test`, `pnpm build` from the root. Lint allows zero warnings.
- `pnpm test:e2e` runs the Playwright tests in `apps/web/e2e/`, in Chromium; install it once with `pnpm --filter web exec playwright install chromium`. They build the app and start it on port 3000, which must be free, and with `CI` set they start the build CI made. A dev server fails piicasso's test: in development, React adds what server components read to every page and reply, the phrase included. iicebreaker's tests skip without `ABLY_API_KEY`, while piicasso's runs anyway. Each iicebreaker test makes two guests and piicasso's makes one, against a limit of 30 an hour per IP that `pnpm db:reset` clears.
- `pnpm format` runs Prettier with Tailwind class sorting.
- `pnpm bootstrap` sets up a clone end to end: dependencies, env files, the `compose.yaml` Postgres, migrations, seed, content. The `/setup` skill runs it and troubleshoots.
- `pnpm content:check` checks every game's content schedule and reports its runway. It reads only the files, so it needs no database, and CI runs it on every pull request.
- `pnpm content:load` writes every game's schedule into the database, keeping each date's entry as it ran once that date has begun anywhere. It loads nothing while a schedule has problems, a second run changes nothing, and `pnpm bootstrap`, `pnpm db:reset`, CI and every preview and production deploy run it.
- `pnpm piicasso:generate "Time flies" "Break the ice"` makes a piicasso puzzle from each phrase, or from each line of `--file <path>`, on the dates after the schedule's last. `--count <n>` makes puzzles from phrases the language model suggests, and `--remake <date>` re-makes a puzzle whose date hasn't started, whole or one painting at a time; `--help` lists every option. It reads `OPENAI_API_KEY` and `BLOB_READ_WRITE_TOKEN` from `apps/web/.env`, so it runs only on the author's machine, and a real run costs money: never run it unasked.
- Schema changes: edit `packages/database/prisma/schema.prisma`, run `pnpm db:migrate:dev`, commit the migration folder.
- A new environment variable is declared in `turbo.json` (`globalPassThroughEnv`) and added to `apps/web/.env.example`.

## Where code goes

- Product identity (`APP_NAME`) and the launch date (`LAUNCH_DATE`) live in `packages/config/src/index.js`. Nothing else hard-codes the product name.
- Daily content lives in `packages/content` (`@workspace/content`): each game's content type, listed in `CONTENT_TYPES` (`src/content-types.js`), and its schedule in `schedules/<slug>/`, one `YYYY-MM-DD.json` file per date. The package never imports the Prisma client; ESLint enforces this. Its `@workspace/content/disk` entry reads and writes the files and is for scripts and tests only, because the web app reads content from the database.
- piicasso's puzzle generator lives in `packages/piicasso-generator` (`@workspace/piicasso-generator`), the only code that calls OpenAI or Vercel Blob, behind one small module each for the language model, the painter and storage. Its core, `src/generate.js`, takes those services as arguments, so its tests fake them. It reads and writes schedules only through `@workspace/content/disk`, and never touches a database.
- A feature lives in `apps/web/features/<feature>/`: `components/`, `api/` (TanStack Query hooks around Server Actions), `schemas/` (Zod), `server/` (Server Actions and writes), `lib/` (pure helpers with colocated `*.test.js`).
- Reads go through `@workspace/database/queries/*` and stay read-only. Writes live in feature `server/` code. The Prisma client may be imported only from `features/*/server`, `app/api`, pages, layouts, `scripts/`, and the `database` and `auth` packages; ESLint enforces this in `packages/eslint-config/guardrails.js`.
- Live updates go through `packages/realtime` (`@workspace/realtime`), the only code that imports Ably's SDK; the `no-ably-imports` guardrail enforces this. A write lands in Postgres first, then its `server/` code publishes a small event through the `server` entry, and the page follows the channel with the `browser` entry's hook. The package knows no game: each game names its channels. Without `ABLY_API_KEY`, nothing publishes and pages work without live updates.
- Server Actions return `{ status, message, data? }`. Map Zod errors with `invalidFields` from `apps/web/lib/action-response.js`.
- Route access is declared in `apps/web/constants/routes.js` and enforced by `apps/web/proxy.js`. A route not listed as public or auth is protected.
- Shared UI is shadcn-style in `packages/ui/src/components/`; design tokens live in `packages/ui/src/styles/globals.css`. The brand mark is `packages/ui/src/icons/brand-mark.jsx` and the wordmark `packages/ui/src/components/wordmark.jsx`.
- Server code reports failures with `console.error(message, context)`, where `context` is a plain object. An error tracker plugs in there.

## Engineering rules

### Code comments

Default to no explanatory comment. Clear names, focused functions, structure, and types carry the meaning; comments supply context the code cannot express.

- Explain non-obvious constraints, invariants, design decisions, ordering dependencies, third-party quirks, or side effects. For workarounds and intentional oddities, state why they are necessary and what would break if changed.
- For a complex algorithm, use one overview above the implementation to explain the approach, rather than per-line narration.
- Keep routine prose docblocks to one or two sentences about non-obvious behavior or API contracts, where that context is needed. JSDoc supplies types in this JavaScript repo: preserve useful type declarations and typed `@param` / `@returns` tags, including on private helpers. Extra prose and tags such as `@throws` or `@deprecated` must add useful contract information.
- Keep explanatory comments self-contained: state the relevant behavior or constraint directly. Never cite ticket IDs, issue or pull-request links, conversations, or external documentation URLs; traceability belongs in commit messages. Preserve required license and legal attribution notices.
- Omit restatements of code or test names, section banners, dividers, `#region` markers, edit-history narration, commented-out code, placeholders, and chatty introductions.
- Fix underlying lint or type issues. When a suppression is necessary, explain why and use the narrowest scope and specific rule, preferably a single line. Use `@ts-expect-error` for necessary type suppressions, never `@ts-ignore`.

Before finishing, read every added or changed comment. Remove it if a competent engineer could understand and safely change the code without it, unless it supplies type information or a required legal or tooling directive. Improve names or structure when a comment is compensating for unclear code. Update or remove stale comments in the affected code. During review, request a comment only when specific missing context matters to understanding or safely changing the code.

## Agent skills

### Vendored skills

`.claude/skills/` holds skills from `mattpocock/skills`, pinned in `skills-lock.json`, beside this repo's own `excalidraw-skill` and `setup`. Update by reinstalling as copies, `npx skills add mattpocock/skills -s <names> -a claude-code -y`; `npx skills update` moves them into an `.agents/` directory behind symlinks. `implement`, `implement-spec`, `code-review` and `to-tickets` carry local changes, which a reinstall overwrites: read their current copies first, then re-apply those changes to the new ones.

### Issue tracker

Issues live in Linear: the personal workspace, team **Kendrick Johnson**, project named after this folder, through the `linear-personal` MCP server. See `docs/agents/issue-tracker.md`.

### Triage labels

The five canonical roles, each label string equal to its name: `needs-triage`, `needs-info`, `ready-for-agent`, `ready-for-human`, `wontfix`. See `docs/agents/triage-labels.md`.

### Domain docs

Single-context: one `GLOSSARY.md` and one `docs/adr/` at the repo root, both gitignored and local to this machine. See `docs/agents/domain.md`.
