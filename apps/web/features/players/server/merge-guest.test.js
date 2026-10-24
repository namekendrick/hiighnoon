import { describe, expect, it } from "vitest";

import { mergeGuest } from "./merge-guest";

const GUEST = {
  id: "guest-1",
  isAnonymous: true,
  email: "temp-q8f2kx@guest.invalid",
};

const REGISTERED_PLAYER = {
  id: "player-1",
  isAnonymous: false,
  email: "ada@example.test",
};

const IDS = { guestId: GUEST.id, playerId: REGISTERED_PLAYER.id };

/**
 * A database in memory, with a fake game's table, behind a stand-in for
 * Prisma's interactive transaction: a transaction's writes are kept only when
 * its work finishes. `ran` records each step and deletion, in order, with the
 * client it ran on, and `clients` holds the client each transaction handed out.
 */
function fakeDatabase({
  users = [GUEST, REGISTERED_PLAYER],
  plays = [{ playerId: GUEST.id, localDate: "2026-10-23" }],
} = {}) {
  let committed = { users, plays };
  const clients = [];
  const ran = [];

  async function transaction(work) {
    let staged = committed;
    const tx = {
      $queryRaw: async (_query, id) =>
        staged.users.filter((user) => user.id === id),
      user: {
        delete: async ({ where }) => {
          ran.push({ deleted: where.id, tx });
          staged = {
            ...staged,
            users: staged.users.filter((user) => user.id !== where.id),
          };
        },
      },
      fakeGamePlay: {
        updateMany: async ({ where, data }) => {
          staged = {
            ...staged,
            plays: staged.plays.map((play) =>
              play.playerId === where.playerId ? { ...play, ...data } : play,
            ),
          };
        },
      },
    };
    clients.push(tx);
    await work(tx);
    committed = staged;
  }

  return { transaction, clients, ran, committed: () => committed };
}

/**
 * A fake game's merge step: it moves the guest's plays onto the player.
 *
 * @param {ReturnType<typeof fakeDatabase>} database
 */
function fakeGameStep(database) {
  return {
    name: "fake-game",
    async merge({ tx, guestId, playerId }) {
      database.ran.push({ step: "fake-game", tx, guestId, playerId });
      await tx.fakeGamePlay.updateMany({
        where: { playerId: guestId },
        data: { playerId },
      });
    },
  };
}

/**
 * A merge step that only records that it ran, or throws `failure` when given.
 *
 * @param {ReturnType<typeof fakeDatabase>} database
 * @param {string} name
 * @param {Error} [failure]
 */
function recordingStep(database, name, failure) {
  return {
    name,
    async merge({ tx, guestId, playerId }) {
      database.ran.push({ step: name, tx, guestId, playerId });
      if (failure) throw failure;
    },
  };
}

describe("mergeGuest", () => {
  it("runs every step once, in order, with both players' ids, inside one transaction, then deletes the guest", async () => {
    const database = fakeDatabase();
    const steps = [
      fakeGameStep(database),
      recordingStep(database, "second-step"),
    ];

    await mergeGuest(IDS, { steps, transaction: database.transaction });

    expect(database.clients).toHaveLength(1);
    const [tx] = database.clients;
    expect(database.ran).toEqual([
      { step: "fake-game", tx, guestId: "guest-1", playerId: "player-1" },
      { step: "second-step", tx, guestId: "guest-1", playerId: "player-1" },
      { deleted: "guest-1", tx },
    ]);
  });

  it("stops at a step that throws, deletes nothing, rolls back and passes the error on, naming the step", async () => {
    const database = fakeDatabase();
    const before = database.committed();
    const failure = new Error("The second step failed");
    const steps = [
      fakeGameStep(database),
      recordingStep(database, "failing-step", failure),
      recordingStep(database, "third-step"),
    ];

    await expect(
      mergeGuest(IDS, { steps, transaction: database.transaction }),
    ).rejects.toMatchObject({ step: "failing-step", cause: failure });
    expect(database.ran.map(({ step }) => step)).toEqual([
      "fake-game",
      "failing-step",
    ]);
    expect(database.committed()).toEqual(before);
  });

  it("runs no steps for a guest who is already gone", async () => {
    const database = fakeDatabase({ users: [REGISTERED_PLAYER] });
    const before = database.committed();
    const steps = [
      fakeGameStep(database),
      recordingStep(database, "second-step"),
    ];

    await mergeGuest(IDS, { steps, transaction: database.transaction });

    expect(database.ran).toEqual([]);
    expect(database.committed()).toEqual(before);
  });

  it.each([
    ["is no longer flagged a guest", { ...GUEST, isAnonymous: false }],
    [
      "has an email that isn't a placeholder",
      { ...GUEST, email: "grace@example.test" },
    ],
  ])("refuses a row that %s, running no steps", async (_, row) => {
    const database = fakeDatabase({ users: [row, REGISTERED_PLAYER] });
    const before = database.committed();
    const steps = [
      fakeGameStep(database),
      recordingStep(database, "second-step"),
    ];

    await expect(
      mergeGuest(IDS, { steps, transaction: database.transaction }),
    ).rejects.toThrow("isn't a guest");
    expect(database.ran).toEqual([]);
    expect(database.committed()).toEqual(before);
  });
});
