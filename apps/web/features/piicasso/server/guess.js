"use server";

import { revalidatePath } from "next/cache";

import { prisma } from "@workspace/database";

import { piicassoRoute } from "@/constants/routes";
import { NEW_PUZZLE } from "@/features/piicasso/lib/guess-refusal";
import { hasEnded, progressAfterGuess } from "@/features/piicasso/lib/guessing";
import { puzzleForPlayer } from "@/features/piicasso/lib/puzzle-for-player";
import { guessSchema } from "@/features/piicasso/schemas/guess";
import { getTodaysPuzzle } from "@/features/piicasso/server/todays-puzzle";
import { guardAction } from "@/features/players/server/current-player";
import { failureReply, invalidFields } from "@/lib/action-response";

/**
 * @typedef {import("@workspace/database").Prisma.TransactionClient} TransactionClient
 * @typedef {import("@workspace/database/queries/piicasso").Progress} Progress
 */

/**
 * Only the player's puzzle for their local date when the guess arrives takes
 * guesses, and any other is refused alike, so no other puzzle can be probed.
 * A letter already guessed, and a guess once the puzzle has ended, succeed and
 * change nothing.
 *
 * @param {unknown} puzzleId
 * @param {unknown} letter One letter, A to Z, in either case.
 */
export async function guessLetter(puzzleId, letter) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  const validatedLetter = guessSchema.safeParse(letter);
  if (!validatedLetter.success) return invalidFields(validatedLetter.error);
  if (typeof puzzleId !== "string") return NEW_PUZZLE;

  try {
    const moment = new Date();
    const { puzzle } = await getTodaysPuzzle(player, moment);
    if (puzzle?.id !== puzzleId) return NEW_PUZZLE;

    const { progress, isChanged } = await prisma.$transaction((tx) =>
      applyGuess(tx, {
        puzzle,
        playerId: player.id,
        letter: validatedLetter.data,
        moment,
      }),
    );
    if (isChanged) revalidatePath(piicassoRoute);

    return {
      status: 200,
      message: isChanged ? "Guess saved" : "Guess changed nothing",
      data: { puzzle: puzzleForPlayer(puzzle, progress) },
    };
  } catch (error) {
    return failureReply(
      "Guessing a letter failed",
      { puzzle_id: puzzleId, player_id: player.id },
      error,
    );
  }
}

/**
 * @param {TransactionClient} tx
 * @param {{ puzzle: import("@workspace/database/queries/piicasso").Puzzle, playerId: string, letter: string, moment: Date }} guess
 * @returns {Promise<{ progress: Progress, isChanged: boolean }>}
 */
async function applyGuess(tx, { puzzle, playerId, letter, moment }) {
  const key = { puzzleId: puzzle.id, playerId };
  // A first guess made at the same time in another tab waits here for this
  // one's row, then adds none, rather than failing on the key.
  await tx.piicassoProgress.createMany({ data: [key], skipDuplicates: true });
  // Guesses on the same progress wait here for each other, so each applies to
  // the progress the one before it left: guesses from two tabs both count, a
  // double click counts once, and there's never a fourth strike.
  await tx.$queryRaw`
    SELECT 1 FROM "PiicassoProgress"
    WHERE "puzzleId" = ${puzzle.id} AND "playerId" = ${playerId}
    FOR UPDATE`;

  const before = await tx.piicassoProgress.findUniqueOrThrow({
    where: { puzzleId_playerId: key },
    select: { guesses: true, strikes: true, isSolved: true },
  });
  const after = progressAfterGuess(puzzle.phrase, before, letter);
  if (after === before) return { progress: before, isChanged: false };

  await tx.piicassoProgress.update({
    where: { puzzleId_playerId: key },
    data: { ...after, endedAt: hasEnded(after) ? moment : null },
  });
  return { progress: after, isChanged: true };
}
