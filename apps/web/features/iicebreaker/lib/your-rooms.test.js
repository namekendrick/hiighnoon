import { describe, expect, it } from "vitest";

import { cardChip, cardLink, listedRooms, wayBack } from "./your-rooms";

const MOMENT = new Date("2026-10-23T20:00:00.000Z");

// As read for Grace at MOMENT.
const ADAS_ROOM = {
  code: "k7m2qz",
  closesAt: new Date("2026-10-24T07:00:00.000Z"),
  question: {
    id: "question-1",
    text: "What's your favorite way to unwind after work?",
  },
  creator: { id: "player-1", displayName: "Ada Lovelace" },
  playerCount: 3,
  hasAnswered: true,
  joinedAt: new Date("2026-10-23T18:00:00.000Z"),
};

const GRACES_ROOM = {
  code: "w3n8rt",
  closesAt: new Date("2026-10-24T00:00:00.000Z"),
  question: {
    id: "question-1",
    text: "What's your favorite way to unwind after work?",
  },
  creator: { id: "guest-1", displayName: "Grace Hopper" },
  playerCount: 1,
  hasAnswered: false,
  joinedAt: new Date("2026-10-23T19:30:00.000Z"),
};

/**
 * @param {...object} rooms
 */
const playerRooms = (...rooms) => ({ rooms, latestAnswerAt: null });

describe("cardLink", () => {
  it("opens the room when the player has one open room", () => {
    expect(cardLink(playerRooms(ADAS_ROOM), MOMENT)).toBe(
      "/iicebreaker/k7m2qz",
    );
  });

  it("goes to /iicebreaker when the player has two open rooms", () => {
    expect(cardLink(playerRooms(ADAS_ROOM, GRACES_ROOM), MOMENT)).toBe(
      "/iicebreaker",
    );
  });

  it("goes to /iicebreaker when the player has no open rooms", () => {
    expect(cardLink(playerRooms(), MOMENT)).toBe("/iicebreaker");
  });

  it("doesn't count a room that has closed by the moment", () => {
    const gracesRoomClosed = new Date("2026-10-24T00:00:00.000Z");

    expect(
      cardLink(playerRooms(ADAS_ROOM, GRACES_ROOM), gracesRoomClosed),
    ).toBe("/iicebreaker/k7m2qz");
  });
});

describe("cardChip", () => {
  const GRACE = {
    id: "guest-1",
    isGuest: true,
    email: "",
    displayName: "Grace Hopper",
    timeZone: "America/Los_Angeles",
  };

  const TODAYS_QUESTION = {
    id: "question-1",
    date: "2026-10-23",
    text: "What's your favorite way to unwind after work?",
  };

  const EARLIER_TODAY = new Date("2026-10-23T18:05:00.000Z");

  it('says "New question" to a player yet to answer today, with no room waiting on them', () => {
    expect(cardChip(playerRooms(), GRACE, TODAYS_QUESTION, MOMENT)).toEqual({
      label: "New question",
    });
  });

  it('says "Played today", with a check, once the player has answered today', () => {
    const answeredToday = { rooms: [ADAS_ROOM], latestAnswerAt: EARLIER_TODAY };

    expect(cardChip(answeredToday, GRACE, TODAYS_QUESTION, MOMENT)).toEqual({
      label: "Played today",
      icon: "check",
    });
  });

  it('says "Waiting on your answer" over "Played today" while any open room is waiting on the player, even after they answered another', () => {
    const oneOfTwoAnswered = {
      rooms: [ADAS_ROOM, GRACES_ROOM],
      latestAnswerAt: EARLIER_TODAY,
    };

    expect(cardChip(oneOfTwoAnswered, GRACE, TODAYS_QUESTION, MOMENT)).toEqual({
      label: "Waiting on your answer",
    });
  });

  it("doesn't wait on a room that has closed by the moment", () => {
    const gracesRoomClosed = new Date("2026-10-24T00:00:00.000Z");

    expect(
      cardChip(
        playerRooms(GRACES_ROOM),
        GRACE,
        TODAYS_QUESTION,
        gracesRoomClosed,
      ),
    ).toEqual({ label: "New question" });
  });

  it('gives nobody "New question" on a day with a question', () => {
    expect(cardChip(playerRooms(), null, TODAYS_QUESTION, MOMENT)).toEqual({
      label: "New question",
    });
  });

  it.each([
    ["yet to answer today", playerRooms()],
    ["with a room waiting on them", playerRooms(GRACES_ROOM)],
    [
      "who has answered today",
      { rooms: [ADAS_ROOM], latestAnswerAt: EARLIER_TODAY },
    ],
  ])(
    "gives a player %s no chip while there's no question today",
    (_, given) => {
      expect(cardChip(given, GRACE, null, MOMENT)).toBeNull();
    },
  );

  describe("on the player's local date", () => {
    // The last moment of 2026-10-22 in Los Angeles, when UTC is on 2026-10-23,
    // as at MOMENT.
    const LATE_ON_THE_DAY_BEFORE = new Date("2026-10-23T06:59:59.999Z");

    it("doesn't count an answer late on the player's previous local date as today", () => {
      const answeredTheDayBefore = {
        rooms: [],
        latestAnswerAt: LATE_ON_THE_DAY_BEFORE,
      };

      expect(
        cardChip(answeredTheDayBefore, GRACE, TODAYS_QUESTION, MOMENT),
      ).toEqual({ label: "New question" });
    });

    it("counts an answer just after midnight in Pacific/Auckland as today, while UTC is still on the day before", () => {
      const graceInAuckland = { ...GRACE, timeZone: "Pacific/Auckland" };
      // 00:05 on 2026-10-24 in Auckland, 11:05 on 2026-10-23 in UTC.
      const answeredJustAfterMidnight = {
        rooms: [],
        latestAnswerAt: new Date("2026-10-23T11:05:00.000Z"),
      };
      // Later on 2026-10-24 in Auckland, by when UTC is on 2026-10-24 too.
      const laterThatDay = new Date("2026-10-24T02:00:00.000Z");

      expect(
        cardChip(
          answeredJustAfterMidnight,
          graceInAuckland,
          TODAYS_QUESTION,
          laterThatDay,
        ),
      ).toEqual({ label: "Played today", icon: "check" });
    });

    it("counts in UTC for a player whose browser hasn't reported a time zone", () => {
      const graceWithoutTimeZone = { ...GRACE, timeZone: "" };
      const answeredEarlierInUtc = {
        rooms: [],
        latestAnswerAt: LATE_ON_THE_DAY_BEFORE,
      };

      expect(
        cardChip(
          answeredEarlierInUtc,
          graceWithoutTimeZone,
          TODAYS_QUESTION,
          MOMENT,
        ),
      ).toEqual({ label: "Played today", icon: "check" });
    });

    it("still counts an answer in a room that has since closed", () => {
      // Past a teammate's midnight in UTC, which closed the room Grace
      // answered, but still 2026-10-23 for her in Los Angeles.
      const afterTheRoomClosed = new Date("2026-10-24T02:00:00.000Z");
      const answeredInAClosedRoom = {
        rooms: [],
        latestAnswerAt: EARLIER_TODAY,
      };

      expect(
        cardChip(
          answeredInAClosedRoom,
          GRACE,
          TODAYS_QUESTION,
          afterTheRoomClosed,
        ),
      ).toEqual({ label: "Played today", icon: "check" });
    });
  });
});

describe("wayBack", () => {
  // A closed or full room Grace holds no place in.
  const LINUS_ROOM_CODE = "p4x9vb";

  it("goes back into the room when the player has one other open room", () => {
    expect(wayBack(playerRooms(ADAS_ROOM), LINUS_ROOM_CODE, MOMENT)).toEqual({
      label: "Back to your room",
      href: "/iicebreaker/k7m2qz",
    });
  });

  it("goes to your rooms when the player has two or more other open rooms", () => {
    expect(
      wayBack(playerRooms(ADAS_ROOM, GRACES_ROOM), LINUS_ROOM_CODE, MOMENT),
    ).toEqual({ label: "See your rooms", href: "/iicebreaker" });
  });

  it("leaves starting a room to the room's own button when the player has no other open room", () => {
    expect(wayBack(playerRooms(), LINUS_ROOM_CODE, MOMENT)).toBeNull();
  });

  it("doesn't count the room itself, though the player holds a place in it", () => {
    expect(
      wayBack(playerRooms(ADAS_ROOM, GRACES_ROOM), GRACES_ROOM.code, MOMENT),
    ).toEqual({ label: "Back to your room", href: "/iicebreaker/k7m2qz" });
  });

  it("doesn't count a room that has closed by the moment", () => {
    const gracesRoomClosed = new Date("2026-10-24T00:00:00.000Z");

    expect(
      wayBack(
        playerRooms(ADAS_ROOM, GRACES_ROOM),
        LINUS_ROOM_CODE,
        gracesRoomClosed,
      ),
    ).toEqual({ label: "Back to your room", href: "/iicebreaker/k7m2qz" });
  });
});

describe("listedRooms", () => {
  const GRACE = "guest-1";

  const TODAYS_QUESTION = {
    id: "question-1",
    date: "2026-10-23",
    text: "What's your favorite way to unwind after work?",
  };

  // Started by a teammate in Auckland, where it's already the next date, so it
  // asks that date's question.
  const LINUS_ROOM = {
    code: "p4x9vd",
    closesAt: new Date("2026-10-24T11:00:00.000Z"),
    question: {
      id: "question-2",
      text: "What are the top 3 items on your bucket list?",
    },
    creator: { id: "player-2", displayName: "Linus" },
    playerCount: 5,
    hasAnswered: false,
    joinedAt: new Date("2026-10-23T18:30:00.000Z"),
  };

  it("lists the room the player joined last first", () => {
    const rooms = listedRooms(
      playerRooms(ADAS_ROOM, GRACES_ROOM, LINUS_ROOM),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(rooms.map((room) => room.href)).toEqual([
      "/iicebreaker/w3n8rt",
      "/iicebreaker/p4x9vd",
      "/iicebreaker/k7m2qz",
    ]);
  });

  it("leaves out a room that has closed by the moment", () => {
    const gracesRoomClosed = new Date("2026-10-24T00:00:00.000Z");

    const rooms = listedRooms(
      playerRooms(ADAS_ROOM, GRACES_ROOM),
      GRACE,
      TODAYS_QUESTION,
      gracesRoomClosed,
    );

    expect(rooms.map((room) => room.href)).toEqual(["/iicebreaker/k7m2qz"]);
  });

  it("says the player started their own room", () => {
    const [room] = listedRooms(
      playerRooms(GRACES_ROOM),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.startedBy).toBe("You started it");
  });

  it("names who started anyone else's room by their current display name", () => {
    const [room] = listedRooms(
      playerRooms(ADAS_ROOM),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.startedBy).toBe("Started by Ada Lovelace");
  });

  it.each([
    ["once its creator is deleted", null],
    [
      "while its creator has no display name",
      { id: "player-2", displayName: null },
    ],
  ])("gives no line on who started a room %s", (_, creator) => {
    const [room] = listedRooms(
      playerRooms({ ...LINUS_ROOM, creator }),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.startedBy).toBeNull();
  });

  it.each([
    ["one player", 1, "1 player"],
    ["five players", 5, "5 players"],
  ])("says how many players a room has, with %s", (_, playerCount, line) => {
    const [room] = listedRooms(
      playerRooms({ ...ADAS_ROOM, playerCount }),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.playersLine).toBe(line);
  });

  it.each([
    ["has answered", true, "Answered"],
    ["hasn't answered yet", false, "Not answered yet"],
  ])("says when the player %s", (_, hasAnswered, line) => {
    const [room] = listedRooms(
      playerRooms({ ...ADAS_ROOM, hasAnswered }),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.answeredLine).toBe(line);
  });

  it("leaves out the question of a room that asks today's question", () => {
    const [room] = listedRooms(
      playerRooms(ADAS_ROOM),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.question).toBeNull();
  });

  it("shows the question of a room that asks another", () => {
    const [room] = listedRooms(
      playerRooms(LINUS_ROOM),
      GRACE,
      TODAYS_QUESTION,
      MOMENT,
    );

    expect(room.question).toBe("What are the top 3 items on your bucket list?");
  });

  it("shows each room's question on a day with no question", () => {
    const [room] = listedRooms(playerRooms(ADAS_ROOM), GRACE, null, MOMENT);

    expect(room.question).toBe(
      "What's your favorite way to unwind after work?",
    );
  });
});
