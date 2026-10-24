import "server-only";

import { prisma } from "@workspace/database";

/**
 * Counts a request against `key` and says whether it is within `max` for the
 * key's current window, which starts at its first request after the last
 * window ran out. Fails open: the request is allowed when the check fails.
 *
 * @param {string} key
 * @param {{ windowMs: number, max: number }} limit
 * @returns {Promise<boolean>} Whether the request is allowed.
 */
export async function checkRateLimit(key, { windowMs, max }) {
  try {
    // One statement, so simultaneous requests each get their own count. A read
    // followed by a write would let them all see room under `max`.
    const [{ count }] = await prisma.$queryRaw`
      INSERT INTO "RateLimit" ("id", "key", "count", "lastRequest")
      VALUES (gen_random_uuid()::text, ${key}, 1, (extract(epoch FROM now()) * 1000)::bigint)
      ON CONFLICT ("key") DO UPDATE SET
        "count" = CASE
          WHEN "RateLimit"."lastRequest" < EXCLUDED."lastRequest" - ${windowMs} THEN 1
          ELSE "RateLimit"."count" + 1
        END,
        "lastRequest" = CASE
          WHEN "RateLimit"."lastRequest" < EXCLUDED."lastRequest" - ${windowMs} THEN EXCLUDED."lastRequest"
          ELSE "RateLimit"."lastRequest"
        END
      RETURNING "count"`;
    return count <= max;
  } catch (error) {
    console.error("Rate limit check failed", {
      error_message: error?.message,
    });
    return true;
  }
}
