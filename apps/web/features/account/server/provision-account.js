import "server-only";

import { requireAuth } from "@workspace/auth/auth-utils";
import { prisma } from "@workspace/database";

import { createAccountRecord } from "@/features/account/server/create-account-record";

/**
 * Provisions the signed-in user's first account exactly once. The claim on
 * `User.provisionedAt` and the account creation share one transaction, so two
 * concurrent first visits produce one account: the loser's claim matches no
 * row and the call returns null.
 *
 * @returns {Promise<{ accountId: string } | null>}
 */
export async function provisionAccountForUser() {
  const session = await requireAuth();
  const { id: userId, email } = session.user;

  try {
    const accountId = await prisma.$transaction(async (tx) => {
      const claim = await tx.user.updateMany({
        where: { id: userId, provisionedAt: null },
        data: { provisionedAt: new Date() },
      });
      if (claim.count === 0) return null;

      const account = await createAccountRecord(tx, { name: email, userId });
      return account.id;
    });

    return accountId ? { accountId } : null;
  } catch (error) {
    console.error("Account provisioning failed", {
      user_id: userId,
      error_message: error?.message,
    });
    return null;
  }
}
