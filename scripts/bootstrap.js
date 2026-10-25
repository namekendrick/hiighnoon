#!/usr/bin/env node
/**
 * Sets up a fresh clone end to end: dependencies, env files, a local Postgres
 * in Docker, migrations, the seed login, and every game's content. Rerunning is
 * safe. Values already set in the env files stay, the container is reused, and
 * the migrations, the seed and the content load are idempotent.
 *
 *   pnpm bootstrap                      Postgres from compose.yaml on port 5432
 *   POSTGRES_PORT=5433 pnpm bootstrap   the same on another port
 *   pnpm bootstrap --no-docker          use the DATABASE_URL already in the env files
 */

import { spawnSync } from "node:child_process";
import { randomBytes } from "node:crypto";
import { copyFileSync, existsSync, readFileSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const WEB_ENV = path.join(ROOT, "apps/web/.env");
const DATABASE_ENV = path.join(ROOT, "packages/database/.env");

const useDocker = !process.argv.includes("--no-docker");
const port = process.env.POSTGRES_PORT ?? "5432";

/** The URL of the Postgres that compose.yaml runs. The script owns URLs of this shape. */
const LOCAL_DATABASE_URL = `postgresql://app:app@localhost:${port}/app`;
const LOCAL_DATABASE_URL_PATTERN =
  /^postgresql:\/\/app:app@localhost:\d+\/app$/;

const WEB_DEFAULTS = {
  BETTER_AUTH_SECRET: () => randomBytes(32).toString("base64"),
  BETTER_AUTH_URL: "http://localhost:3000",
  NEXT_PUBLIC_APP_URL: "http://localhost:3000",
  SEED_USER_EMAIL: "dev@example.com",
};

function step(message) {
  console.log(`\n▸ ${message}`);
}

function fail(message) {
  console.error(`\n✖ ${message}\n`);
  process.exit(1);
}

function run(command, args, { capture = false } = {}) {
  return spawnSync(command, args, {
    cwd: ROOT,
    stdio: capture ? "pipe" : "inherit",
    encoding: "utf8",
    shell: process.platform === "win32",
  });
}

function runOrFail(command, args, hint) {
  const result = run(command, args);
  if (result.error) fail(`${command} could not start: ${result.error.message}`);
  if (result.status !== 0) fail(hint);
}

function commandWorks(command, args) {
  const result = run(command, args, { capture: true });
  return !result.error && result.status === 0;
}

/** KEY=value pairs of an env file, values as written. */
function readEnv(file) {
  const values = new Map();
  for (const line of readFileSync(file, "utf8").split("\n")) {
    const match = line.match(/^([A-Z0-9_]+)=(.*)$/);
    if (match) values.set(match[1], match[2].trim());
  }
  return values;
}

/** Sets KEY in place, appending the line when the file has no such key. */
function writeEnvValue(file, key, value) {
  const content = readFileSync(file, "utf8");
  const line = new RegExp(`^${key}=.*$`, "m");
  const entry = `${key}=${value}`;
  writeFileSync(
    file,
    line.test(content)
      ? content.replace(line, () => entry)
      : `${content.replace(/\n*$/, "\n")}${entry}\n`,
  );
}

function ensureEnvFile(file) {
  const relative = path.relative(ROOT, file);
  if (existsSync(file)) {
    console.log(`  ${relative} exists`);
    return;
  }
  copyFileSync(`${file}.example`, file);
  console.log(`  created ${relative} from ${relative}.example`);
}

function fillDefaults(file, defaults) {
  const current = readEnv(file);
  for (const [key, value] of Object.entries(defaults)) {
    if (current.get(key)) continue;
    writeEnvValue(file, key, typeof value === "function" ? value() : value);
    console.log(`  set ${key}`);
  }
}

/**
 * Which database to use. An empty or script-owned local URL means the compose
 * container, rewritten for the current port. Any other URL is the user's:
 * it is kept and Docker is skipped.
 */
function resolveDatabase() {
  const current =
    readEnv(WEB_ENV).get("DATABASE_URL") ||
    readEnv(DATABASE_ENV).get("DATABASE_URL");

  if (!current) {
    if (!useDocker) {
      fail(
        "DATABASE_URL is empty. Set it in apps/web/.env and packages/database/.env, or run without --no-docker to use the compose.yaml Postgres.",
      );
    }
    return { url: LOCAL_DATABASE_URL, docker: true };
  }
  if (useDocker && LOCAL_DATABASE_URL_PATTERN.test(current)) {
    return { url: LOCAL_DATABASE_URL, docker: true };
  }
  return { url: current, docker: false };
}

function startPostgres() {
  if (!commandWorks("docker", ["info"])) {
    fail(
      [
        "Docker is not available.",
        "  Install Docker Desktop (https://docs.docker.com/get-docker/), OrbStack, or Colima, start it, and rerun.",
        "  Or point DATABASE_URL in apps/web/.env and packages/database/.env at any Postgres and run: pnpm bootstrap --no-docker",
      ].join("\n"),
    );
  }
  runOrFail(
    "pnpm",
    ["db:up"],
    `Postgres did not start. If Docker reported that port ${port} is already allocated, rerun with a free port: POSTGRES_PORT=5433 pnpm bootstrap`,
  );
}

function main() {
  const [major] = process.versions.node.split(".").map(Number);
  if (major < 20) {
    fail(`Node 20 or newer is required; found ${process.versions.node}.`);
  }
  if (!commandWorks("pnpm", ["--version"])) {
    fail("pnpm is not installed. Run: corepack enable");
  }

  step("Installing dependencies");
  runOrFail("pnpm", ["install"], "pnpm install failed.");

  step("Preparing env files");
  ensureEnvFile(WEB_ENV);
  ensureEnvFile(DATABASE_ENV);
  fillDefaults(WEB_ENV, WEB_DEFAULTS);

  const database = resolveDatabase();
  writeEnvValue(WEB_ENV, "DATABASE_URL", database.url);
  writeEnvValue(DATABASE_ENV, "DATABASE_URL", database.url);
  console.log(`  DATABASE_URL ${database.url}`);

  if (database.docker) {
    step("Starting Postgres (compose.yaml)");
    startPostgres();
  }

  step("Applying migrations");
  runOrFail(
    "pnpm",
    ["db:migrate:deploy"],
    "Migrations failed. Is the database reachable at DATABASE_URL? For the compose container, check: docker compose ps",
  );

  step("Seeding");
  runOrFail("pnpm", ["db:seed"], "Seed failed.");

  step("Loading content");
  runOrFail(
    "pnpm",
    ["content:load"],
    "Loading content failed. Run pnpm content:check to check the schedules.",
  );

  const env = readEnv(WEB_ENV);
  console.log(`
✔ Ready.

  Start      pnpm dev
  Sign in    http://localhost:3000/login
  Email      ${env.get("SEED_USER_EMAIL")}   (apps/web/.env)
  Database   ${database.url}${database.docker ? "   (pnpm db:up / pnpm db:down)" : ""}

  Sign in with that email and the code pnpm dev prints in its output. The code
  also arrives by email once RESEND_API_KEY and EMAIL_FROM_ADDRESS are set in
  apps/web/.env, and rooms update live once ABLY_API_KEY is set there.
`);
}

main();
