import { describe, expect, it } from "vitest";

import { planMerge } from "./merge-plan";

const NO_ROOMS = { guestPlaces: [], playerPlaces: [], createdRoomIds: [] };

const NOTHING = {
  deleteAnswers: [],
  moveAnswers: [],
  deletePlaces: [],
  movePlaces: [],
  changeCreators: [],
};

const GUEST = "guest-1";
const PLAYER = "player-1";
const OTHER_PLAYER = "player-2";

// Each room is named for the case of the merge it holds. Another player sits
// in some of them, and the guest started "guest-left" and then left it.
const ROWS = {
  rooms: [
    { id: "only-guest-in", creatorId: GUEST },
    { id: "only-guest-in-unanswered", creatorId: OTHER_PLAYER },
    { id: "both-answered", creatorId: PLAYER },
    { id: "only-guest-answered", creatorId: GUEST },
    { id: "only-player-answered", creatorId: OTHER_PLAYER },
    { id: "neither-answered", creatorId: PLAYER },
    { id: "guest-left", creatorId: GUEST },
    { id: "only-player-in", creatorId: PLAYER },
  ],
  places: [
    { roomId: "only-guest-in", playerId: GUEST },
    { roomId: "only-guest-in", playerId: OTHER_PLAYER },
    { roomId: "only-guest-in-unanswered", playerId: GUEST },
    { roomId: "both-answered", playerId: PLAYER },
    { roomId: "both-answered", playerId: GUEST },
    { roomId: "both-answered", playerId: OTHER_PLAYER },
    { roomId: "only-guest-answered", playerId: GUEST },
    { roomId: "only-guest-answered", playerId: PLAYER },
    { roomId: "only-player-answered", playerId: GUEST },
    { roomId: "only-player-answered", playerId: PLAYER },
    { roomId: "neither-answered", playerId: PLAYER },
    { roomId: "neither-answered", playerId: GUEST },
    { roomId: "guest-left", playerId: OTHER_PLAYER },
    { roomId: "only-player-in", playerId: PLAYER },
  ],
  answers: [
    { roomId: "only-guest-in", playerId: GUEST, text: "Grace's answer" },
    { roomId: "only-guest-in", playerId: OTHER_PLAYER, text: "Linus's answer" },
    { roomId: "both-answered", playerId: PLAYER, text: "Ada's answer" },
    { roomId: "both-answered", playerId: GUEST, text: "Grace's answer" },
    { roomId: "both-answered", playerId: OTHER_PLAYER, text: "Linus's answer" },
    { roomId: "only-guest-answered", playerId: GUEST, text: "Grace's answer" },
    { roomId: "only-player-answered", playerId: PLAYER, text: "Ada's answer" },
    { roomId: "guest-left", playerId: OTHER_PLAYER, text: "Linus's answer" },
    { roomId: "only-player-in", playerId: PLAYER, text: "Ada's answer" },
  ],
};

/**
 * What the merge step reads from `rows` when `GUEST` signs in as `PLAYER`.
 *
 * @param {typeof ROWS} rows
 */
function readsOf({ rooms, places, answers }) {
  /** @param {string} playerId */
  const placesOf = (playerId) =>
    places
      .filter((place) => place.playerId === playerId)
      .map(({ roomId }) => ({
        roomId,
        hasAnswered: answers.some(
          (answer) => answer.roomId === roomId && answer.playerId === playerId,
        ),
      }));
  const guestPlaces = placesOf(GUEST);
  const guestRoomIds = guestPlaces.map(({ roomId }) => roomId);

  return {
    guestPlaces,
    playerPlaces: placesOf(PLAYER).filter(({ roomId }) =>
      guestRoomIds.includes(roomId),
    ),
    createdRoomIds: rooms
      .filter((room) => room.creatorId === GUEST)
      .map(({ id }) => id),
  };
}

/**
 * @param {{ roomId: string, playerId: string }[]} rows Places or answers.
 * @param {string[]} roomIds
 */
const withoutGuestsIn = (rows, roomIds) =>
  rows.filter(
    (row) => !(row.playerId === GUEST && roomIds.includes(row.roomId)),
  );

/**
 * @param {{ roomId: string, playerId: string }[]} rows Places or answers.
 * @param {string[]} roomIds
 */
const withGuestsMovedIn = (rows, roomIds) =>
  rows.map((row) =>
    row.playerId === GUEST && roomIds.includes(row.roomId)
      ? { ...row, playerId: PLAYER }
      : row,
  );

/**
 * The rows once `plan` is applied to them in the merge step's order, as the
 * database applies it: deleting a place deletes its answer, and moving a place
 * to another player moves its answer with it.
 *
 * @param {typeof ROWS} rows
 * @param {import("./merge-plan").MergePlan} plan
 */
function applied(rows, plan) {
  let { rooms, places, answers } = rows;
  answers = withoutGuestsIn(answers, plan.deleteAnswers);
  answers = withGuestsMovedIn(answers, plan.moveAnswers);
  places = withoutGuestsIn(places, plan.deletePlaces);
  answers = withoutGuestsIn(answers, plan.deletePlaces);
  places = withGuestsMovedIn(places, plan.movePlaces);
  answers = withGuestsMovedIn(answers, plan.movePlaces);
  rooms = rooms.map((room) =>
    plan.changeCreators.includes(room.id)
      ? { ...room, creatorId: PLAYER }
      : room,
  );
  return { rooms, places, answers };
}

/** @param {typeof ROWS} rows */
const merged = (rows) => applied(rows, planMerge(readsOf(rows)));

/**
 * @param {{ roomId: string, playerId: string }[]} rows
 * @returns {string[]}
 */
const roomsAndPlayersOf = (rows) =>
  rows.map(({ roomId, playerId }) => `${roomId} ${playerId}`);

describe("planMerge", () => {
  it("plans nothing for a guest with no rooms", () => {
    expect(planMerge(NO_ROOMS)).toEqual(NOTHING);
  });

  it.each([
    ["with their answer", true],
    ["before they've answered", false],
  ])(
    "moves the guest's place in a room only the guest is in, %s",
    (_, hasAnswered) => {
      const guestPlaces = [{ roomId: "room-1", hasAnswered }];

      expect(planMerge({ ...NO_ROOMS, guestPlaces })).toEqual({
        ...NOTHING,
        movePlaces: ["room-1"],
      });
    },
  );

  it("keeps the registered player's answer in a room both answered, deleting the guest's answer and place", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [{ roomId: "room-1", hasAnswered: true }],
      playerPlaces: [{ roomId: "room-1", hasAnswered: true }],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      deleteAnswers: ["room-1"],
      deletePlaces: ["room-1"],
    });
  });

  it("keeps the guest's answer in a room only the guest answered, moving it onto the registered player's place", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [{ roomId: "room-1", hasAnswered: true }],
      playerPlaces: [{ roomId: "room-1", hasAnswered: false }],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      moveAnswers: ["room-1"],
      deletePlaces: ["room-1"],
    });
  });

  it.each([
    ["only the registered player answered", true],
    ["neither answered", false],
  ])("drops the guest's place in a room where %s", (_, playerHasAnswered) => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [{ roomId: "room-1", hasAnswered: false }],
      playerPlaces: [{ roomId: "room-1", hasAnswered: playerHasAnswered }],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      deletePlaces: ["room-1"],
    });
  });

  it("moves the rooms the guest created to the registered player, one the guest has left included", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [{ roomId: "room-1", hasAnswered: false }],
      createdRoomIds: ["room-1", "room-2"],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      movePlaces: ["room-1"],
      changeCreators: ["room-1", "room-2"],
    });
  });

  describe("applied to rows in memory", () => {
    it("leaves the guest no places, answers or rooms", () => {
      const { places, answers, rooms } = merged(ROWS);

      expect({
        places: places.filter((place) => place.playerId === GUEST),
        answers: answers.filter((answer) => answer.playerId === GUEST),
        rooms: rooms.filter((room) => room.creatorId === GUEST),
      }).toEqual({ places: [], answers: [], rooms: [] });
    });

    it("leaves each room at most one place and one answer per player", () => {
      const { places, answers } = merged(ROWS);

      expect(roomsAndPlayersOf(places)).toEqual([
        ...new Set(roomsAndPlayersOf(places)),
      ]);
      expect(roomsAndPlayersOf(answers)).toEqual([
        ...new Set(roomsAndPlayersOf(answers)),
      ]);
    });

    it("loses no answer but the guest's in a room where the registered player had one", () => {
      const { answers } = merged(ROWS);

      const lost = ROWS.answers.filter(
        (answer) =>
          !answers.some(
            (kept) =>
              kept.roomId === answer.roomId && kept.text === answer.text,
          ),
      );
      expect(lost).toEqual([
        { roomId: "both-answered", playerId: GUEST, text: "Grace's answer" },
      ]);
    });
  });
});
