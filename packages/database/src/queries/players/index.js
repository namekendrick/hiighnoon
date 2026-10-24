import { prisma } from "@workspace/database";

/**
 * The registered player with `email`, in any letter case, or `null`. A guest
 * is never found.
 *
 * @param {string} email
 * @returns {Promise<{ id: string } | null>}
 */
export async function findRegisteredPlayerByEmail(email) {
  return prisma.user.findUnique({
    where: { email: email.toLowerCase(), isAnonymous: false },
    select: { id: true },
  });
}
