import { describe, expect, it } from "vitest";

import { planMerge } from "./merge-plan";

const NOTHING = {
  deletePlayerProgress: [],
  deleteGuestProgress: [],
  moveGuestProgress: [],
};

const GUEST = "guest-1";
const PLAYER = "player-1";
const OTHER_PLAYER = "player-2";

/**
 * @param {string} puzzleId
 * @param {string} playerId
 * @param {string[]} guesses
 * @param {boolean | null} isSolved
 */
const progressRow = (puzzleId, playerId, guesses, isSolved) => ({
  puzzleId,
  playerId,
  guesses,
  isSolved,
});

// Each puzzle is named for the case of the merge it holds. The guest's
// guesses start with E and the registered player's with T, so progress tells
// whose it was. Another player has progress on one of the puzzles.
const ROWS = [
  progressRow("only-guest-played", GUEST, ["E"], null),
  progressRow("both-ended", GUEST, ["E", "A", "S"], true),
  progressRow("both-ended", PLAYER, ["T", "Q", "X", "Z"], false),
  progressRow("only-guest-ended", GUEST, ["E", "A", "S"], true),
  progressRow("only-guest-ended", PLAYER, ["T"], null),
  progressRow("only-guest-ended", OTHER_PLAYER, ["A"], null),
  progressRow("neither-ended", GUEST, ["E"], null),
  progressRow("neither-ended", PLAYER, ["T"], null),
  progressRow("only-player-ended", GUEST, ["E"], null),
  progressRow("only-player-ended", PLAYER, ["T", "A", "S"], true),
  progressRow("only-player-played", PLAYER, ["T"], null),
];

/**
 * What the merge step reads from `rows` when `GUEST` signs in as `PLAYER`.
 *
 * @param {typeof ROWS} rows
 */
function readsOf(rows) {
  /** @param {string} playerId */
  const progressOf = (playerId) =>
    rows
      .filter((row) => row.playerId === playerId)
      .map(({ puzzleId, isSolved }) => ({ puzzleId, isSolved }));
  const guestProgress = progressOf(GUEST);
  const guestPuzzleIds = guestProgress.map(({ puzzleId }) => puzzleId);

  return {
    guestProgress,
    playerProgress: progressOf(PLAYER).filter(({ puzzleId }) =>
      guestPuzzleIds.includes(puzzleId),
    ),
  };
}

/**
 * @param {typeof ROWS} rows
 * @param {string} playerId
 * @param {string[]} puzzleIds
 */
const withoutProgress = (rows, playerId, puzzleIds) =>
  rows.filter(
    (row) => !(row.playerId === playerId && puzzleIds.includes(row.puzzleId)),
  );

/**
 * The rows once `plan` is applied to them in the merge step's order. Progress
 * is keyed by puzzle and player, so, as the database does, it refuses to move
 * the guest's progress onto a puzzle the registered player still has
 * progress on.
 *
 * @param {typeof ROWS} rows
 * @param {import("./merge-plan").MergePlan} plan
 */
function applied(rows, plan) {
  const remaining = withoutProgress(
    withoutProgress(rows, PLAYER, plan.deletePlayerProgress),
    GUEST,
    plan.deleteGuestProgress,
  );
  return remaining.map((row) => {
    if (
      row.playerId !== GUEST ||
      !plan.moveGuestProgress.includes(row.puzzleId)
    )
      return row;
    if (
      remaining.some(
        (other) => other.playerId === PLAYER && other.puzzleId === row.puzzleId,
      )
    )
      throw new Error(`The registered player has progress on ${row.puzzleId}`);
    return { ...row, playerId: PLAYER };
  });
}

/** @param {typeof ROWS} rows */
const merged = (rows) => applied(rows, planMerge(readsOf(rows)));

describe("planMerge", () => {
  it("plans nothing for a guest with no progress", () => {
    expect(planMerge({ guestProgress: [], playerProgress: [] })).toEqual(
      NOTHING,
    );
  });

  it.each([
    ["under way", null],
    ["solved", true],
    ["not solved", false],
  ])(
    "moves progress only the guest has to the registered player, %s",
    (_, isSolved) => {
      const reads = {
        guestProgress: [{ puzzleId: "puzzle-1", isSolved }],
        playerProgress: [],
      };

      expect(planMerge(reads)).toEqual({
        ...NOTHING,
        moveGuestProgress: ["puzzle-1"],
      });
    },
  );

  it.each([
    ["when both solved it", true, true],
    ["when only the registered player solved it", false, true],
    ["even when only the guest solved it", true, false],
  ])(
    "keeps the registered player's result where both have ended, deleting the guest's, %s",
    (_, guestSolved, playerSolved) => {
      const reads = {
        guestProgress: [{ puzzleId: "puzzle-1", isSolved: guestSolved }],
        playerProgress: [{ puzzleId: "puzzle-1", isSolved: playerSolved }],
      };

      expect(planMerge(reads)).toEqual({
        ...NOTHING,
        deleteGuestProgress: ["puzzle-1"],
      });
    },
  );

  it.each([
    ["solved", true],
    ["not solved", false],
  ])(
    "replaces the registered player's unfinished progress with the guest's result, %s",
    (_, guestSolved) => {
      const reads = {
        guestProgress: [{ puzzleId: "puzzle-1", isSolved: guestSolved }],
        playerProgress: [{ puzzleId: "puzzle-1", isSolved: null }],
      };

      expect(planMerge(reads)).toEqual({
        ...NOTHING,
        deletePlayerProgress: ["puzzle-1"],
        moveGuestProgress: ["puzzle-1"],
      });
    },
  );

  it("keeps the registered player's progress where neither has ended, deleting the guest's", () => {
    const reads = {
      guestProgress: [{ puzzleId: "puzzle-1", isSolved: null }],
      playerProgress: [{ puzzleId: "puzzle-1", isSolved: null }],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      deleteGuestProgress: ["puzzle-1"],
    });
  });

  it.each([
    ["solved", true],
    ["not solved", false],
  ])(
    "keeps the registered player's result over the guest's unfinished progress, %s",
    (_, playerSolved) => {
      const reads = {
        guestProgress: [{ puzzleId: "puzzle-1", isSolved: null }],
        playerProgress: [{ puzzleId: "puzzle-1", isSolved: playerSolved }],
      };

      expect(planMerge(reads)).toEqual({
        ...NOTHING,
        deleteGuestProgress: ["puzzle-1"],
      });
    },
  );

  it("leaves alone the registered player's progress on puzzles the guest hasn't played", () => {
    const reads = {
      guestProgress: [{ puzzleId: "puzzle-1", isSolved: true }],
      playerProgress: [
        { puzzleId: "puzzle-2", isSolved: null },
        { puzzleId: "puzzle-3", isSolved: false },
      ],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      moveGuestProgress: ["puzzle-1"],
    });
  });

  describe("applied to rows in memory", () => {
    it("leaves the guest no progress", () => {
      expect(merged(ROWS).filter(({ playerId }) => playerId === GUEST)).toEqual(
        [],
      );
    });

    it("leaves the registered player the progress that wins on each puzzle the guest played", () => {
      const guestPuzzleIds = readsOf(ROWS).guestProgress.map(
        ({ puzzleId }) => puzzleId,
      );

      expect(
        merged(ROWS).filter(
          ({ puzzleId, playerId }) =>
            playerId === PLAYER && guestPuzzleIds.includes(puzzleId),
        ),
      ).toEqual([
        progressRow("only-guest-played", PLAYER, ["E"], null),
        progressRow("both-ended", PLAYER, ["T", "Q", "X", "Z"], false),
        progressRow("only-guest-ended", PLAYER, ["E", "A", "S"], true),
        progressRow("neither-ended", PLAYER, ["T"], null),
        progressRow("only-player-ended", PLAYER, ["T", "A", "S"], true),
      ]);
    });

    it("leaves the registered player's other progress, and another player's, as it was", () => {
      expect(merged(ROWS)).toEqual(
        expect.arrayContaining([
          progressRow("only-player-played", PLAYER, ["T"], null),
          progressRow("only-guest-ended", OTHER_PLAYER, ["A"], null),
        ]),
      );
    });
  });
});
