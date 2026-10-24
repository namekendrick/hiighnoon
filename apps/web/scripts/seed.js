import "dotenv/config";

import { prisma } from "@workspace/database";

const email = process.env.SEED_USER_EMAIL?.trim().toLowerCase();

async function main() {
  if (!email) {
    console.log("Seed skipped: set SEED_USER_EMAIL to seed a verified login.");
    return;
  }

  // Signing in with a code needs only a verified user row, no auth account.
  await prisma.user.upsert({
    where: { email },
    update: { emailVerified: true },
    create: { email, name: email, emailVerified: true },
  });

  console.log(
    `Seeded ${email}. Sign in at /login with it; pnpm dev prints the code.`,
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
