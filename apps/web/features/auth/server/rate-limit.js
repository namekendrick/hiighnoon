import "server-only";

import { prisma } from "@workspace/database";

export async function checkRateLimit(key, { windowMs, max }) {
  const now = Date.now();

  try {
    const existing = await prisma.rateLimit.findUnique({ where: { key } });

    if (!existing || now - Number(existing.lastRequest) > windowMs) {
      await prisma.rateLimit.upsert({
        where: { key },
        create: { key, count: 1, lastRequest: BigInt(now) },
        update: { count: 1, lastRequest: BigInt(now) },
      });
      return true;
    }

    if (existing.count >= max) return false;

    await prisma.rateLimit.update({
      where: { key },
      data: { count: { increment: 1 } },
    });
    return true;
  } catch (error) {
    console.error("Signup rate limit check failed", {
      rate_limit_key: key,
      error_message: error?.message,
    });
    return true;
  }
}
