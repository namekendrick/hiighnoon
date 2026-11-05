import { describe, expect, it } from "vitest";

import { planMerge } from "./merge-plan";

const NO_ROOMS = {
  guestPlaces: [],
  playerPlaces: [],
  createdRoomIds: [],
  hostedRoomIds: [],
  revealAuthorRoomIds: [],
};

const NOTHING = {
  deleteAnswers: [],
  moveAnswers: [],
  deletePlaces: [],
  movePlaces: [],
  changeCreators: [],
  changeHosts: [],
  changeRevealAuthors: [],
  changeRevealVersions: [],
};

const GUEST = "guest-1";
const PLAYER = "player-1";
const OTHER_PLAYER = "player-2";

const SHOWN_AT = new Date("2026-10-23T19:00:00.000Z");
const MERGED_AT = new Date("2026-10-23T20:00:00.000Z");

/**
 * @param {string} roomId
 * @param {string} playerId
 * @param {string} text
 * @param {{ isHidden?: boolean, shownAt?: Date | null }} [flags]
 */
const answerRow = (roomId, playerId, text, flags = {}) => ({
  roomId,
  playerId,
  text,
  isHidden: false,
  shownAt: null,
  ...flags,
});

// Each room is named for the case of the merge it holds. Another player sits
// in some of them, and the guest started "guest-left" and then left it. The
// guest hosts the rooms they started, and "only-player-answered", whose reveal
// they started once its creator had left. Reveals show the guest's answer in
// "only-guest-in" and in "both-answered-showing-guest", and did in
// "guest-left" and "guest-left-player-answered" until it went with them.
const ROWS = {
  rooms: [
    {
      id: "only-guest-in",
      creatorId: GUEST,
      hostId: GUEST,
      revealAuthorId: GUEST,
      revealVersion: 4,
    },
    {
      id: "only-guest-in-unanswered",
      creatorId: OTHER_PLAYER,
      hostId: OTHER_PLAYER,
      revealAuthorId: null,
      revealVersion: 4,
    },
    {
      id: "both-answered",
      creatorId: PLAYER,
      hostId: PLAYER,
      revealAuthorId: OTHER_PLAYER,
      revealVersion: 4,
    },
    {
      id: "both-answered-showing-guest",
      creatorId: PLAYER,
      hostId: PLAYER,
      revealAuthorId: GUEST,
      revealVersion: 4,
    },
    {
      id: "only-guest-answered",
      creatorId: GUEST,
      hostId: GUEST,
      revealAuthorId: null,
      revealVersion: 4,
    },
    {
      id: "only-player-answered",
      creatorId: OTHER_PLAYER,
      hostId: GUEST,
      revealAuthorId: PLAYER,
      revealVersion: 4,
    },
    {
      id: "neither-answered",
      creatorId: PLAYER,
      hostId: PLAYER,
      revealAuthorId: null,
      revealVersion: 4,
    },
    {
      id: "guest-left",
      creatorId: GUEST,
      hostId: GUEST,
      revealAuthorId: GUEST,
      revealVersion: 4,
    },
    {
      id: "guest-left-player-answered",
      creatorId: OTHER_PLAYER,
      hostId: OTHER_PLAYER,
      revealAuthorId: GUEST,
      revealVersion: 4,
    },
    {
      id: "only-player-in",
      creatorId: PLAYER,
      hostId: PLAYER,
      revealAuthorId: null,
      revealVersion: 4,
    },
  ],
  places: [
    { roomId: "only-guest-in", playerId: GUEST },
    { roomId: "only-guest-in", playerId: OTHER_PLAYER },
    { roomId: "only-guest-in-unanswered", playerId: GUEST },
    { roomId: "both-answered", playerId: PLAYER },
    { roomId: "both-answered", playerId: GUEST },
    { roomId: "both-answered", playerId: OTHER_PLAYER },
    { roomId: "both-answered-showing-guest", playerId: PLAYER },
    { roomId: "both-answered-showing-guest", playerId: GUEST },
    { roomId: "only-guest-answered", playerId: GUEST },
    { roomId: "only-guest-answered", playerId: PLAYER },
    { roomId: "only-player-answered", playerId: GUEST },
    { roomId: "only-player-answered", playerId: PLAYER },
    { roomId: "neither-answered", playerId: PLAYER },
    { roomId: "neither-answered", playerId: GUEST },
    { roomId: "guest-left", playerId: OTHER_PLAYER },
    { roomId: "guest-left-player-answered", playerId: PLAYER },
    { roomId: "guest-left-player-answered", playerId: OTHER_PLAYER },
    { roomId: "only-player-in", playerId: PLAYER },
  ],
  answers: [
    answerRow("only-guest-in", GUEST, "Grace's answer", { shownAt: SHOWN_AT }),
    answerRow("only-guest-in", OTHER_PLAYER, "Linus's answer"),
    answerRow("both-answered", PLAYER, "Ada's answer"),
    answerRow("both-answered", GUEST, "Grace's answer", {
      isHidden: true,
      shownAt: SHOWN_AT,
    }),
    answerRow("both-answered", OTHER_PLAYER, "Linus's answer", {
      shownAt: SHOWN_AT,
    }),
    answerRow("both-answered-showing-guest", PLAYER, "Ada's answer"),
    answerRow("both-answered-showing-guest", GUEST, "Grace's answer", {
      shownAt: SHOWN_AT,
    }),
    answerRow("only-guest-answered", GUEST, "Grace's answer", {
      isHidden: true,
    }),
    answerRow("only-player-answered", PLAYER, "Ada's answer", {
      shownAt: SHOWN_AT,
    }),
    answerRow("guest-left", OTHER_PLAYER, "Linus's answer"),
    answerRow("guest-left-player-answered", PLAYER, "Ada's answer"),
    answerRow("guest-left-player-answered", OTHER_PLAYER, "Linus's answer", {
      shownAt: SHOWN_AT,
    }),
    answerRow("only-player-in", PLAYER, "Ada's answer"),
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
  /** @param {"creatorId" | "hostId" | "revealAuthorId"} column */
  const roomIdsNamingGuest = (column) =>
    rooms.filter((room) => room[column] === GUEST).map(({ id }) => id);

  return {
    guestPlaces,
    playerPlaces: placesOf(PLAYER).filter(({ roomId }) =>
      guestRoomIds.includes(roomId),
    ),
    createdRoomIds: roomIdsNamingGuest("creatorId"),
    hostedRoomIds: roomIdsNamingGuest("hostId"),
    revealAuthorRoomIds: roomIdsNamingGuest("revealAuthorId"),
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
 * @param {typeof ROWS.rooms} rooms
 * @param {"creatorId" | "hostId" | "revealAuthorId"} column
 * @param {string[]} roomIds
 */
const withPlayerAs = (rooms, column, roomIds) =>
  rooms.map((room) =>
    roomIds.includes(room.id) ? { ...room, [column]: PLAYER } : room,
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
  rooms = withPlayerAs(rooms, "creatorId", plan.changeCreators);
  rooms = withPlayerAs(rooms, "hostId", plan.changeHosts);
  rooms = withPlayerAs(rooms, "revealAuthorId", plan.changeRevealAuthors);
  for (const roomId of plan.changeRevealVersions)
    rooms = rooms.map((room) =>
      room.id === roomId
        ? { ...room, revealVersion: room.revealVersion + 1 }
        : room,
    );
  answers = answers.map((row) =>
    row.playerId === PLAYER &&
    row.shownAt === null &&
    plan.changeRevealAuthors.includes(row.roomId)
      ? { ...row, shownAt: MERGED_AT }
      : row,
  );
  return { rooms, places, answers };
}

/** @param {typeof ROWS} rows */
const merged = (rows) => applied(rows, planMerge(readsOf(rows)));

/**
 * The answer the reveal in the room `roomId` shows, or `undefined` once it has
 * gone with its author.
 *
 * @param {typeof ROWS} rows
 * @param {string} roomId
 */
const answerShownIn = ({ rooms, answers }, roomId) => {
  const { revealAuthorId } = rooms.find(({ id }) => id === roomId);
  return answers.find(
    (answer) => answer.roomId === roomId && answer.playerId === revealAuthorId,
  );
};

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

  it("moves the rooms the guest hosts to the registered player, one the guest has left included", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [{ roomId: "room-1", hasAnswered: false }],
      hostedRoomIds: ["room-1", "room-2"],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      movePlaces: ["room-1"],
      changeHosts: ["room-1", "room-2"],
      changeRevealVersions: ["room-1", "room-2"],
    });
  });

  it("changes no host for a guest who hosts nothing, in a room they created included", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [{ roomId: "room-1", hasAnswered: true }],
      createdRoomIds: ["room-1"],
    };

    expect(planMerge(reads).changeHosts).toEqual([]);
  });

  it("moves a reveal showing the guest's answer onto the registered player's, whoever hosts it", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [
        { roomId: "room-1", hasAnswered: true },
        { roomId: "room-2", hasAnswered: true },
      ],
      hostedRoomIds: ["room-1"],
      revealAuthorRoomIds: ["room-1", "room-2"],
    };

    expect(planMerge(reads)).toEqual({
      ...NOTHING,
      movePlaces: ["room-1", "room-2"],
      changeHosts: ["room-1"],
      changeRevealAuthors: ["room-1", "room-2"],
      changeRevealVersions: ["room-1", "room-2"],
    });
  });

  it("moves the reveal's version on once in each room whose host or reveal it changes", () => {
    const reads = {
      ...NO_ROOMS,
      guestPlaces: [
        { roomId: "room-1", hasAnswered: true },
        { roomId: "room-3", hasAnswered: true },
      ],
      hostedRoomIds: ["room-1", "room-2"],
      revealAuthorRoomIds: ["room-1", "room-3", "room-4"],
    };

    expect(planMerge(reads).changeRevealVersions).toEqual([
      "room-1",
      "room-2",
      "room-3",
    ]);
  });

  it.each([
    ["once they've left it", []],
    [
      "once they've left it and joined it again",
      [{ roomId: "room-2", hasAnswered: false }],
    ],
  ])(
    "leaves a reveal showing an answer the guest took with them when they left, %s",
    (_, otherGuestPlaces) => {
      const reads = {
        ...NO_ROOMS,
        guestPlaces: [
          { roomId: "room-1", hasAnswered: true },
          ...otherGuestPlaces,
        ],
        revealAuthorRoomIds: ["room-1", "room-2"],
      };

      expect(planMerge(reads).changeRevealAuthors).toEqual(["room-1"]);
    },
  );

  describe("applied to rows in memory", () => {
    it("leaves the guest no places or answers, and no room they created, host or show the answer of", () => {
      const { places, answers, rooms } = merged(ROWS);

      expect({
        places: places.filter((place) => place.playerId === GUEST),
        answers: answers.filter((answer) => answer.playerId === GUEST),
        rooms: rooms
          .filter((room) =>
            [room.creatorId, room.hostId, room.revealAuthorId].includes(GUEST),
          )
          .map(({ id }) => id),
      }).toEqual({
        places: [],
        answers: [],
        // Deleting the guest clears them as the author these reveals show.
        rooms: ["guest-left", "guest-left-player-answered"],
      });
    });

    it("never moves a reveal whose answer went with the guest onto the registered player's own", () => {
      const { answers } = merged(ROWS);

      expect(answerShownIn(merged(ROWS), "guest-left-player-answered")).toBe(
        undefined,
      );
      expect(
        answers.filter(
          ({ roomId, playerId }) =>
            roomId === "guest-left-player-answered" && playerId === PLAYER,
        ),
      ).toEqual([
        answerRow("guest-left-player-answered", PLAYER, "Ada's answer"),
      ]);
    });

    it("makes the registered player host of every room the guest hosted, and changes no other host", () => {
      const { rooms } = merged(ROWS);

      expect(
        Object.fromEntries(rooms.map(({ id, hostId }) => [id, hostId])),
      ).toEqual({
        "only-guest-in": PLAYER,
        "only-guest-in-unanswered": OTHER_PLAYER,
        "both-answered": PLAYER,
        "both-answered-showing-guest": PLAYER,
        "only-guest-answered": PLAYER,
        "only-player-answered": PLAYER,
        "neither-answered": PLAYER,
        "guest-left": PLAYER,
        "guest-left-player-answered": OTHER_PLAYER,
        "only-player-in": PLAYER,
      });
    });

    it("moves the reveal's version on by one in each room whose host or reveal moves, and in no other", () => {
      const { rooms } = merged(ROWS);

      expect(
        Object.fromEntries(
          rooms.map(({ id, revealVersion }) => [id, revealVersion]),
        ),
      ).toEqual({
        "only-guest-in": 5,
        "only-guest-in-unanswered": 4,
        "both-answered": 4,
        "both-answered-showing-guest": 5,
        "only-guest-answered": 5,
        "only-player-answered": 5,
        "neither-answered": 4,
        "guest-left": 5,
        "guest-left-player-answered": 4,
        "only-player-in": 4,
      });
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
      expect(roomsAndPlayersOf(lost)).toEqual([
        "both-answered guest-1",
        "both-answered-showing-guest guest-1",
      ]);
    });

    it("keeps a reveal showing the guest's answer on it, as the registered player's", () => {
      expect(answerShownIn(merged(ROWS), "only-guest-in")).toEqual(
        answerRow("only-guest-in", PLAYER, "Grace's answer", {
          shownAt: SHOWN_AT,
        }),
      );
    });

    it("shows the registered player's own answer, marked shown, in a reveal that showed the guest's where both answered", () => {
      expect(
        answerShownIn(merged(ROWS), "both-answered-showing-guest"),
      ).toEqual(
        answerRow("both-answered-showing-guest", PLAYER, "Ada's answer", {
          shownAt: expect.any(Date),
        }),
      );
    });

    it("keeps a hidden answer the guest gave hidden, as the registered player's", () => {
      const { answers } = merged(ROWS);

      expect(
        answers.filter(({ roomId }) => roomId === "only-guest-answered"),
      ).toEqual([
        answerRow("only-guest-answered", PLAYER, "Grace's answer", {
          isHidden: true,
        }),
      ]);
    });

    it("leaves the registered player's answer its own flags where both answered", () => {
      const { answers } = merged(ROWS);

      expect(
        answers.filter(
          ({ roomId, playerId }) =>
            roomId === "both-answered" && playerId === PLAYER,
        ),
      ).toEqual([answerRow("both-answered", PLAYER, "Ada's answer")]);
    });
  });
});
