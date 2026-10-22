import "dotenv/config";

import { hashPassword } from "better-auth/crypto";
import { prisma } from "@workspace/database";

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

async function main() {
  if (!email || !password) {
    console.log(
      "Seed skipped: set SEED_USER_EMAIL and SEED_USER_PASSWORD to seed a verified login.",
    );
    return;
  }

  await ensureUser(email, password);

  console.log(`Seeded ${email}. Sign in at /login with SEED_USER_PASSWORD.`);
}

main()
  .catch((err) => {
    console.error("Seed failed:", err);
    process.exitCode = 1;
  })
  .finally(async () => {
    await prisma.$disconnect();
  });
