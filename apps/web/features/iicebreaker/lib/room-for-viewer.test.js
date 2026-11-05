import { describe, expect, it } from "vitest";

import { revealShowing } from "./reveal";
import { roomForViewer } from "./room-for-viewer";

const CLOSES_AT = new Date("2026-10-24T07:00:00.000Z");
const BEFORE_CLOSING = new Date("2026-10-23T20:00:00.000Z");
const SHOWN_AT = new Date("2026-10-23T19:00:00.000Z");

// As read, which is the same for every viewer: every answer comes with its
// text. Ada started the room, so she hosts it, and no reveal has started.
const ROOM = {
  id: "room-1",
  code: "k7m2qz",
  date: "2026-10-23",
  closesAt: CLOSES_AT,
  question: { text: "What's your favorite way to unwind after work?" },
  creatorId: "player-1",
  hostId: "player-1",
  revealIsRunning: false,
  revealAuthorId: null,
  revealIsAuthorRevealed: false,
  revealVersion: 0,
  places: [
    {
      player: { id: "player-1", displayName: "Ada Lovelace" },
      answer: { text: "Reading in the garden", isHidden: false, shownAt: null },
    },
    {
      player: { id: "guest-1", displayName: "Grace Hopper" },
      answer: {
        text: "A long walk,\nthen a longer bath",
        isHidden: false,
        shownAt: null,
      },
    },
    { player: { id: "player-2", displayName: "Linus" }, answer: null },
  ],
};

// The same room once Ada has hidden Grace's answer.
const ROOM_WITH_GRACE_HIDDEN = {
  ...ROOM,
  places: ROOM.places.map((place) =>
    place.player.id === "guest-1"
      ? { ...place, answer: { ...place.answer, isHidden: true } }
      : place,
  ),
};

/**
 * Grace's row in the room as `viewerId` sees it.
 *
 * @param {typeof ROOM} room As read.
 * @param {string | null} viewerId
 * @param {Date} [moment]
 */
const gracesRowFor = (room, viewerId, moment = BEFORE_CLOSING) =>
  roomForViewer(room, viewerId, moment).players.find(
    (player) => player.id === "guest-1",
  );

/**
 * @param {number} count
 */
const roomWithPlayers = (count) => ({
  ...ROOM,
  places: Array.from({ length: count }, (_, index) => ({
    player: { id: `player-${index + 1}`, displayName: `Player ${index + 1}` },
    answer: null,
  })),
});

describe("roomForViewer", () => {
  it("gives the room's id, code, date, closing moment and question", () => {
    expect(roomForViewer(ROOM, "guest-1", BEFORE_CLOSING)).toMatchObject({
      id: "room-1",
      code: "k7m2qz",
      date: "2026-10-23",
      closesAt: new Date("2026-10-24T07:00:00.000Z"),
      question: "What's your favorite way to unwind after work?",
    });
  });

  it("lists the players in the order they joined, marking only the viewer's row as theirs", () => {
    expect(roomForViewer(ROOM, "guest-1", BEFORE_CLOSING).players).toEqual([
      {
        id: "player-1",
        displayName: "Ada Lovelace",
        initials: "AL",
        hasAnswered: true,
        answer: "Reading in the garden",
        isHidden: false,
        isViewer: false,
      },
      {
        id: "guest-1",
        displayName: "Grace Hopper",
        initials: "GH",
        hasAnswered: true,
        answer: "A long walk,\nthen a longer bath",
        isHidden: false,
        isViewer: true,
      },
      {
        id: "player-2",
        displayName: "Linus",
        initials: "LI",
        hasAnswered: false,
        answer: null,
        isHidden: false,
        isViewer: false,
      },
    ]);
  });

  it.each([
    ["the viewer", "guest-1"],
    ["a player without a place", "player-9"],
    ["nobody", null],
  ])("shows %s whether each player has answered", (_, viewerId) => {
    const room = roomForViewer(ROOM, viewerId, BEFORE_CLOSING);

    expect(room.players.map((player) => player.hasAnswered)).toEqual([
      true,
      true,
      false,
    ]);
  });

  it("is open a moment before its closing moment", () => {
    const aMomentBefore = new Date("2026-10-24T06:59:59.999Z");

    expect(roomForViewer(ROOM, "guest-1", aMomentBefore).isOpen).toBe(true);
  });

  it.each([
    ["at its closing moment", CLOSES_AT],
    ["after it", new Date("2026-10-25T07:00:00.000Z")],
  ])("is closed %s", (_, moment) => {
    expect(roomForViewer(ROOM, "guest-1", moment).isOpen).toBe(false);
  });

  it("is full with 50 players", () => {
    const room = roomForViewer(roomWithPlayers(50), "player-1", BEFORE_CLOSING);

    expect(room.isFull).toBe(true);
  });

  it("isn't full with 49 players", () => {
    const room = roomForViewer(roomWithPlayers(49), "player-1", BEFORE_CLOSING);

    expect(room.isFull).toBe(false);
  });

  it("puts a viewer with a place in the room", () => {
    expect(roomForViewer(ROOM, "player-2", BEFORE_CLOSING).viewerIsIn).toBe(
      true,
    );
  });

  it.each([
    ["before answering, in an open room", "player-2", BEFORE_CLOSING],
    ["after answering, in an open room", "guest-1", BEFORE_CLOSING],
    ["before answering, in a closed room", "player-2", CLOSES_AT],
    ["after answering, in a closed room", "guest-1", CLOSES_AT],
  ])(
    "gives a player with a place every answer to read, %s",
    (_, viewerId, moment) => {
      const room = roomForViewer(ROOM, viewerId, moment);

      expect(room.players.map((player) => player.answer)).toEqual([
        "Reading in the garden",
        "A long walk,\nthen a longer bath",
        null,
      ]);
    },
  );

  it.each([
    ["a player without a place", "an open", "player-9", BEFORE_CLOSING],
    ["a player without a place", "a closed", "player-9", CLOSES_AT],
    ["nobody", "an open", null, BEFORE_CLOSING],
    ["nobody", "a closed", null, CLOSES_AT],
  ])(
    "gives %s no answer to read in %s room, but shows who has answered",
    (_, __, viewerId, moment) => {
      const room = roomForViewer(ROOM, viewerId, moment);

      expect(
        room.players.map(({ hasAnswered, answer }) => ({
          hasAnswered,
          answer,
        })),
      ).toEqual([
        { hasAnswered: true, answer: null },
        { hasAnswered: true, answer: null },
        { hasAnswered: false, answer: null },
      ]);
    },
  );

  it("gives the viewer their own answer", () => {
    expect(roomForViewer(ROOM, "guest-1", BEFORE_CLOSING).viewerAnswer).toBe(
      "A long walk,\nthen a longer bath",
    );
  });

  it("gives a viewer who hasn't answered no answer", () => {
    expect(
      roomForViewer(ROOM, "player-2", BEFORE_CLOSING).viewerAnswer,
    ).toBeNull();
  });

  it.each([
    ["a player without a place", "player-9"],
    ["nobody", null],
  ])("gives %s no answer, not even one the room holds", (_, viewerId) => {
    expect(
      roomForViewer(ROOM, viewerId, BEFORE_CLOSING).viewerAnswer,
    ).toBeNull();
  });

  it.each([
    ["a player without a place", "player-9"],
    ["nobody", null],
  ])(
    "leaves %s out of the room, with no row marked as theirs",
    (_, viewerId) => {
      const room = roomForViewer(ROOM, viewerId, BEFORE_CLOSING);

      expect(room.viewerIsIn).toBe(false);
      expect(room.players.map((player) => player.isViewer)).toEqual([
        false,
        false,
        false,
      ]);
    },
  );

  describe("a hidden answer", () => {
    it.each([
      ["an open", BEFORE_CLOSING],
      ["a closed", CLOSES_AT],
    ])(
      "is read by the room's creator, marked hidden, in %s room",
      (_, moment) => {
        expect(
          gracesRowFor(ROOM_WITH_GRACE_HIDDEN, "player-1", moment),
        ).toMatchObject({
          hasAnswered: true,
          answer: "A long walk,\nthen a longer bath",
          isHidden: true,
        });
      },
    );

    it.each([
      ["an open", BEFORE_CLOSING],
      ["a closed", CLOSES_AT],
    ])("is read by its author, marked hidden, in %s room", (_, moment) => {
      const room = roomForViewer(ROOM_WITH_GRACE_HIDDEN, "guest-1", moment);

      expect(room.viewerAnswer).toBe("A long walk,\nthen a longer bath");
      expect(room.players.find(({ isViewer }) => isViewer)).toMatchObject({
        answer: "A long walk,\nthen a longer bath",
        isHidden: true,
      });
    });

    it.each([
      ["an open", BEFORE_CLOSING],
      ["a closed", CLOSES_AT],
    ])(
      "shows other players its author answered, with no text and no sign it's hidden, in %s room",
      (_, moment) => {
        expect(
          gracesRowFor(ROOM_WITH_GRACE_HIDDEN, "player-2", moment),
        ).toEqual(gracesRowFor(ROOM, "player-9", moment));
        expect(
          gracesRowFor(ROOM_WITH_GRACE_HIDDEN, "player-2", moment),
        ).toMatchObject({ hasAnswered: true, answer: null, isHidden: false });
      },
    );

    it("leaves the other answers for other players to read", () => {
      const room = roomForViewer(
        ROOM_WITH_GRACE_HIDDEN,
        "player-2",
        BEFORE_CLOSING,
      );

      expect(room.players.map((player) => player.answer)).toEqual([
        "Reading in the garden",
        null,
        null,
      ]);
    });
  });

  it.each([
    ["the room's creator", "player-1", true],
    ["another player in the room", "guest-1", false],
    ["a player without a place", "player-9", false],
    ["nobody", null, false],
  ])("says whether %s is its creator", (_, viewerId, isCreator) => {
    expect(roomForViewer(ROOM, viewerId, BEFORE_CLOSING).viewerIsCreator).toBe(
      isCreator,
    );
  });

  describe("the reveal", () => {
    // Ada's reveal, showing Grace's answer with its author hidden, while
    // Margaret, who joined later, has answered too.
    const SHOWING_GRACE = {
      ...ROOM,
      revealIsRunning: true,
      revealAuthorId: "guest-1",
      revealVersion: 3,
      places: [
        ...ROOM.places.map((place) =>
          place.player.id === "guest-1"
            ? { ...place, answer: { ...place.answer, shownAt: SHOWN_AT } }
            : place,
        ),
        {
          player: { id: "player-3", displayName: "Margaret Hamilton" },
          answer: { text: "Baking bread", isHidden: false, shownAt: null },
        },
      ],
    };

    // The same reveal once Ada has hidden Grace's answer.
    const SHOWING_GRACE_HIDDEN = {
      ...SHOWING_GRACE,
      places: SHOWING_GRACE.places.map((place) =>
        place.player.id === "guest-1"
          ? { ...place, answer: { ...place.answer, isHidden: true } }
          : place,
      ),
    };

    it.each([
      ["a player", "player-2"],
      ["its host", "player-1"],
    ])("is given to %s in the open room", (_, viewerId) => {
      expect(
        roomForViewer(SHOWING_GRACE, viewerId, BEFORE_CLOSING).reveal,
      ).toEqual({
        version: 3,
        hostId: "player-1",
        isRunning: true,
        authorId: "guest-1",
        isAuthorRevealed: false,
        isAnswerHidden: false,
        answersLeft: 2,
      });
    });

    it.each([
      ["another player", "player-2"],
      ["the room's creator", "player-1"],
      ["its author", "guest-1"],
    ])("tells %s that the answer it shows has been hidden", (_, viewerId) => {
      expect(
        roomForViewer(SHOWING_GRACE_HIDDEN, viewerId, BEFORE_CLOSING).reveal,
      ).toMatchObject({ authorId: "guest-1", isAnswerHidden: true });
    });

    it("leaves answers that are hidden or already shown out of those left to show", () => {
      const adaHidden = {
        ...SHOWING_GRACE,
        places: SHOWING_GRACE.places.map((place) =>
          place.player.id === "player-1"
            ? { ...place, answer: { ...place.answer, isHidden: true } }
            : place,
        ),
      };

      expect(
        roomForViewer(adaHidden, "player-2", BEFORE_CLOSING).reveal.answersLeft,
      ).toBe(1);
    });

    it.each([
      [
        "once they've left the room",
        {
          ...SHOWING_GRACE,
          places: SHOWING_GRACE.places.filter(
            ({ player }) => player.id !== "player-1",
          ),
        },
      ],
      ["once they've been deleted", { ...SHOWING_GRACE, hostId: null }],
    ])("has nobody hosting %s", (_, room) => {
      expect(
        roomForViewer(room, "player-2", BEFORE_CLOSING).reveal.hostId,
      ).toBeNull();
    });

    it.each([
      ["a player without a place", "player-9", BEFORE_CLOSING],
      ["nobody", null, BEFORE_CLOSING],
      ["a player in the room, once it has closed", "player-2", CLOSES_AT],
      ["its host, once it has closed", "player-1", CLOSES_AT],
    ])("isn't given to %s", (_, viewerId, moment) => {
      expect(roomForViewer(SHOWING_GRACE, viewerId, moment).reveal).toBeNull();
    });

    it("shows the answer it's showing, with its author", () => {
      const room = roomForViewer(SHOWING_GRACE, "player-2", BEFORE_CLOSING);

      expect(revealShowing(room)).toEqual({
        kind: "answer",
        author: room.players[1],
        authorIndex: 1,
      });
      expect(room.players[1].answer).toBe("A long walk,\nthen a longer bath");
    });

    it.each([
      ["another player", "player-2"],
      ["the room's creator", "player-1"],
      ["its author", "guest-1"],
    ])(
      "shows the answer it's showing as hidden to %s once it's hidden",
      (_, viewerId) => {
        expect(
          revealShowing(
            roomForViewer(SHOWING_GRACE_HIDDEN, viewerId, BEFORE_CLOSING),
          ),
        ).toEqual({ kind: "hidden" });
      },
    );

    it("shows the answer it's showing as gone once its author leaves", () => {
      const graceLeft = {
        ...SHOWING_GRACE,
        places: SHOWING_GRACE.places.filter(
          ({ player }) => player.id !== "guest-1",
        ),
      };

      expect(
        revealShowing(roomForViewer(graceLeft, "player-2", BEFORE_CLOSING)),
      ).toEqual({ kind: "gone" });
    });

    it("shows no answer once every answer has been shown", () => {
      const allShown = { ...SHOWING_GRACE, revealAuthorId: null };

      expect(
        revealShowing(roomForViewer(allShown, "player-2", BEFORE_CLOSING)),
      ).toEqual({ kind: "none" });
    });

    it.each([
      ["before it starts", ROOM, "player-2"],
      ["to a player without a place", SHOWING_GRACE, "player-9"],
    ])("shows nothing %s", (_, room, viewerId) => {
      expect(
        revealShowing(roomForViewer(room, viewerId, BEFORE_CLOSING)),
      ).toBeNull();
    });
  });

  it("counts a creator who has left the room as neither its creator nor a player", () => {
    const afterAdaLeft = {
      ...ROOM_WITH_GRACE_HIDDEN,
      places: ROOM_WITH_GRACE_HIDDEN.places.filter(
        ({ player }) => player.id !== "player-1",
      ),
    };
    const room = roomForViewer(afterAdaLeft, "player-1", BEFORE_CLOSING);

    expect(room).toMatchObject({ viewerIsIn: false, viewerIsCreator: false });
    expect(
      room.players.map(({ id, hasAnswered, answer, isHidden }) => ({
        id,
        hasAnswered,
        answer,
        isHidden,
      })),
    ).toEqual([
      { id: "guest-1", hasAnswered: true, answer: null, isHidden: false },
      { id: "player-2", hasAnswered: false, answer: null, isHidden: false },
    ]);
  });
});
