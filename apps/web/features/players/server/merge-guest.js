import { isGuestEmail } from "@workspace/auth/constants";

/**
 * @typedef {import("@workspace/database").Prisma.TransactionClient} TransactionClient
 */

/**
 * One feature's part of merging a guest into a registered player. `merge`
 * moves every row the feature keeps for the guest onto the player, and where
 * both have data for the same local date, room or puzzle, keeps the player's
 * and drops the guest's, unless only the guest has a result there. It touches
 * no other player's rows and calls no outside service.
 * Every step shares one transaction with Prisma's timeout of a few seconds,
 * so it moves rows with set-based writes, not one write per row.
 *
 * @typedef {object} MergeStep
 * @property {string} name Names the step when the merge fails.
 * @property {(context: { tx: TransactionClient, guestId: string, playerId: string }) => Promise<void>} merge
 */

/** What a merge throws when one of its steps does. `cause` is the step's error. */
export class MergeStepError extends Error {
  /**
   * @param {string} step The failing step's name.
   * @param {unknown} cause
   */
  constructor(step, cause) {
    super(cause instanceof Error ? cause.message : String(cause), { cause });
    this.name = "MergeStepError";
    this.step = step;
  }
}

/**
 * Merges a guest into a registered player in one transaction: it re-reads the
 * guest, refuses a row that is no longer a guest, runs every step in order and
 * deletes the guest last, sessions and all. Nothing runs when the guest is
 * already gone, and any error rolls all of it back.
 *
 * @param {{ guestId: string, playerId: string }} players
 * @param {{ steps: MergeStep[], transaction: (work: (tx: TransactionClient) => Promise<void>) => Promise<void> }} merge
 *   The steps, and a runner for an interactive transaction, such as Prisma's.
 * @returns {Promise<void>}
 */
export async function mergeGuest(
  { guestId, playerId },
  { steps, transaction },
) {
  await transaction(async (tx) => {
    // Locks the guest's row until the merge commits. A second merge of the
    // same guest, as after a double submit, waits here and then finds them
    // gone, and nothing can register the guest while their data moves.
    const [guest] = await tx.$queryRaw`
      SELECT "isAnonymous", "email" FROM "User" WHERE "id" = ${guestId} FOR UPDATE`;
    if (!guest) return;
    if (!guest.isAnonymous || !isGuestEmail(guest.email))
      throw new Error("Refused to merge a player who isn't a guest");

    for (const step of steps) {
      try {
        await step.merge({ tx, guestId, playerId });
      } catch (error) {
        throw new MergeStepError(step.name, error);
      }
    }
    await tx.user.delete({ where: { id: guestId } });
  });
}
