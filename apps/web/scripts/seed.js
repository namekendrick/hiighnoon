import "dotenv/config";

import { hashPassword } from "better-auth/crypto";
import { prisma } from "@workspace/database";

import { createAccountRecord } from "../features/account/server/create-account-record.js";

const email = process.env.SEED_USER_EMAIL?.trim().toLowerCase();
const password = process.env.SEED_USER_PASSWORD;

/**
 * Ensures a verified user with a password credential. Mirrors better-auth's
 * own sign-up write: the user row plus a `credential` auth account whose
 * `accountId` is the user id.
 *
 * @param {string} email
 * @param {string} password
 */
async function ensureUser(email, password) {
  const existing = await prisma.user.findUnique({ where: { email } });

  if (existing) {
    return prisma.user.update({
      where: { id: existing.id },
      data: { emailVerified: true },
    });
  }

  const passwordHash = await hashPassword(password);

  return prisma.$transaction(async (tx) => {
    const user = await tx.user.create({
      data: { email, name: email, emailVerified: true },
    });

    await tx.authAccount.create({
      data: {
        userId: user.id,
        providerId: "credential",
        accountId: user.id,
        password: passwordHash,
      },
    });

    return user;
  });
}

/**
 * Ensures the user operates in an account; a first run names it after their
 * email. Marks the user provisioned in the same transaction, so the entry page
 * treats them like any signed-up operator and never provisions a second
 * account.
 *
 * @param {{ id: string, email: string, provisionedAt: Date | null }} user
 */
async function ensureAccount(user) {
  const existing = await prisma.account.findFirst({
    where: { operators: { some: { userId: user.id } } },
    select: { id: true },
  });
  if (existing) return existing;

  return prisma.$transaction(async (tx) => {
    const account = await createAccountRecord(tx, {
      name: user.email,
      userId: user.id,
    });

    await tx.user.update({
      where: { id: user.id },
      data: { provisionedAt: user.provisionedAt ?? new Date() },
    });

    return account;
  });
}

async function main() {
  if (!email || !password) {
    console.log(
      "Seed skipped: set SEED_USER_EMAIL and SEED_USER_PASSWORD to seed one verified operator with one account.",
    );
    return;
  }

  const user = await ensureUser(email, password);
  const account = await ensureAccount(user);

  console.log(
    `Seeded ${email} as the operator of account ${account.id}. Sign in at /login with SEED_USER_PASSWORD.`,
  );
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
