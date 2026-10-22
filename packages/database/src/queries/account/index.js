import { prisma } from "@workspace/database";

/**
 * Whether `userId` operates in `accountId`. The single membership gate for
 * account reads and writes.
 *
 * @param {string} accountId
 * @param {string} userId
 */
export async function isAccountOperator(accountId, userId) {
  if (!accountId || !userId) return false;
  const operator = await prisma.operator.findUnique({
    where: { accountId_userId: { accountId, userId } },
    select: { id: true },
  });
  return Boolean(operator);
}

/**
 * The accounts `userId` operates in, most recently created first.
 *
 * @param {string} userId
 */
export async function getOperatedAccounts(userId) {
  return prisma.account.findMany({
    where: { operators: { some: { userId } } },
    orderBy: { createdAt: "desc" },
  });
}

/**
 * One account by id, or null when `userId` is not one of its operators.
 *
 * @param {string} accountId
 * @param {string} userId
 */
export async function getAccountById(accountId, userId) {
  if (!accountId || !userId) return null;
  return prisma.account.findFirst({
    where: { id: accountId, operators: { some: { userId } } },
  });
}

/**
 * What the account-entry decision reads: the operator's accounts and when
 * their first account was provisioned, if ever.
 *
 * @param {string} userId
 * @returns {Promise<{ accounts: Array<{ id: string, createdAt: Date }>, provisionedAt: Date | null }>}
 */
export async function getAccountEntryState(userId) {
  const [accounts, user] = await Promise.all([
    getOperatedAccounts(userId),
    prisma.user.findUnique({
      where: { id: userId },
      select: { provisionedAt: true },
    }),
  ]);
  return { accounts, provisionedAt: user?.provisionedAt ?? null };
}
