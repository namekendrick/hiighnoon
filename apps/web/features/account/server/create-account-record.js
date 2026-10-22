/**
 * Creates an account with `userId` as its first operator. Takes the Prisma
 * client or an open transaction, so each caller chooses the transaction
 * boundary.
 *
 * @param {{ account: { create: Function } }} db
 * @param {{ name: string, userId: string }} data
 * @returns {Promise<{ id: string }>}
 */
export function createAccountRecord(db, { name, userId }) {
  return db.account.create({
    data: { name, operators: { create: { userId } } },
    select: { id: true },
  });
}
