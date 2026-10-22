import * as z from "zod";

/**
 * Non-empty identifier guard for server actions and route handlers that take a
 * bare ID argument. Rejects empty/missing/non-string IDs at the boundary so the
 * caller returns a clean 400 instead of letting a malformed value reach Prisma.
 */
export const idSchema = z.string().min(1, "A valid id is required");
