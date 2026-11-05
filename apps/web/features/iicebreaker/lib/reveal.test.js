import { describe, expect, it } from "vitest";

import { revealAfter, takenOverBy } from "./reveal";
import { roomAfterEvent } from "./room-events";

const SHOWN_AT = new Date("2026-10-23T19:00:00.000Z");

/**
 * A random source, like `crypto.getRandomValues`, that fills each array it's
 * given with the next of `values`.
 *
 * @param {number[]} values
 * @returns {(array: Uint32Array) => Uint32Array}
 */
const randomSourceOf = (values) => {
  const remaining = [...values];
  return (array) => {
    for (let i = 0; i < array.length; i += 1) {
      if (remaining.length === 0) throw new Error("The random source ran out");
      array[i] = remaining.shift();
    }
    return array;
  };
};

/**
 * @param {string} id
 * @param {{ isHidden?: boolean, shownAt?: Date | null } | null} [answer]
 *   `null` for a player who hasn't answered.
 */
const place = (id, answer = {}) => ({
  player: { id },
  answer: answer && { isHidden: false, shownAt: null, ...answer },
});

// As read, before any reveal. Ada started the room, so she hosts it. Grace's
// answer is hidden, and Linus hasn't answered.
const ROOM = {
  hostId: "player-1",
  revealIsRunning: false,
  revealAuthorId: null,
  revealIsAuthorRevealed: false,
  revealVersion: 0,
  places: [
    place("player-1"),
    place("guest-1", { isHidden: true }),
    place("player-2", null),
    place("player-3"),
  ],
};

// The same room with its reveal showing Margaret's answer, the last it could.
const SHOWING_LAST = {
  ...ROOM,
  revealIsRunning: true,
  revealAuthorId: "player-3",
  revealVersion: 3,
  places: [
    place("player-1", { shownAt: SHOWN_AT }),
    place("guest-1", { isHidden: true }),
    place("player-2", null),
    place("player-3", { shownAt: SHOWN_AT }),
  ],
};

// The same room once its reveal has shown every answer it could.
const ALL_SHOWN = { ...SHOWING_LAST, revealAuthorId: null, revealVersion: 4 };

// The places of rooms with no answer a reveal could show.
const NOTHING_TO_SHOW = [
  ["no answers", [place("player-1", null), place("player-2", null)]],
  [
    "only a hidden answer",
    [place("player-1", null), place("guest-1", { isHidden: true })],
  ],
];

/**
 * `room` once `change` is written, as the reveal's actions write it.
 *
 * @param {typeof ROOM} room As read.
 * @param {ReturnType<typeof revealAfter>["change"]} change
 */
const afterChange = (room, { room: columns, clearsShown, shows }) => ({
  ...room,
  ...columns,
  places: room.places.map(({ player, answer }) => {
    if (!answer) return { player, answer };
    if (player.id === shows)
      return { player, answer: { ...answer, shownAt: SHOWN_AT } };
    return clearsShown
      ? { player, answer: { ...answer, shownAt: null } }
      : { player, answer };
  }),
});

/**
 * `room` once `playerId` has answered.
 *
 * @param {typeof ROOM} room As read.
 * @param {string} playerId
 */
const afterAnswering = (room, playerId) => ({
  ...room,
  places: room.places.map((place) =>
    place.player.id === playerId
      ? { ...place, answer: { isHidden: false, shownAt: null } }
      : place,
  ),
});

/**
 * Ada's move in `room`, from the version it's at.
 *
 * @param {typeof ROOM} room As read.
 * @param {import("./reveal").RevealMove} move
 * @param {number[]} [randomValues]
 */
const adasMove = (room, move, randomValues = []) =>
  revealAfter(room, move, {
    playerId: "player-1",
    fromVersion: room.revealVersion,
    randomSource: randomSourceOf(randomValues),
  });

describe("revealAfter", () => {
  describe("starting a reveal", () => {
    it.each([
      [0, "player-1"],
      [1, "player-3"],
    ])(
      "shows the answer the random source picks, %i, from every answer that isn't hidden, with its author hidden",
      (value, authorId) => {
        const { change } = revealAfter(ROOM, "start-reveal", {
          playerId: "player-1",
          fromVersion: 0,
          randomSource: randomSourceOf([value]),
        });

        expect(change.reveal).toEqual({
          version: 1,
          hostId: "player-1",
          isRunning: true,
          authorId,
          isAuthorRevealed: false,
          isAnswerHidden: false,
          answersLeft: 1,
        });
      },
    );

    it.each([
      [0, "player-1"],
      [1, "player-3"],
    ])(
      "clears what was shown before, so starting over can pick any answer that isn't hidden, here %i",
      (value, authorId) => {
        const { change } = revealAfter(ALL_SHOWN, "start-reveal", {
          playerId: "player-1",
          fromVersion: 4,
          randomSource: randomSourceOf([value]),
        });

        expect(change).toMatchObject({
          clearsShown: true,
          shows: authorId,
          reveal: { version: 5, authorId, answersLeft: 1 },
        });
      },
    );

    it("draws again a value that would make some answers likelier than others", () => {
      const threeAnswers = afterAnswering(ROOM, "player-2");
      // 2³² leaves 1 over when shared among 3 answers, so its last value is
      // drawn again.
      const { change } = revealAfter(threeAnswers, "start-reveal", {
        playerId: "player-1",
        fromVersion: 0,
        randomSource: randomSourceOf([2 ** 32 - 1, 1]),
      });

      expect(change.reveal.authorId).toBe("player-2");
    });

    it("picks through the platform's random source when it's given none", () => {
      const { change } = revealAfter(ROOM, "start-reveal", {
        playerId: "player-1",
        fromVersion: 0,
      });

      expect(["player-1", "player-3"]).toContain(change.reveal.authorId);
    });

    it.each(NOTHING_TO_SHOW)(
      "is refused with a 409, changing nothing, in a room with %s",
      (_, places) => {
        expect(
          revealAfter({ ...ROOM, places }, "start-reveal", {
            playerId: "player-1",
            fromVersion: 0,
            randomSource: randomSourceOf([0]),
          }),
        ).toEqual({
          refusal: {
            status: 409,
            message: "There are no answers to show yet.",
          },
          change: null,
        });
      },
    );
  });

  describe("revealing the author", () => {
    const SHOWING_ADA = afterChange(
      ROOM,
      adasMove(ROOM, "start-reveal", [0]).change,
    );

    it("reveals who wrote the answer being shown", () => {
      expect(adasMove(SHOWING_ADA, "reveal-author").change).toEqual({
        room: {
          hostId: "player-1",
          revealIsRunning: true,
          revealAuthorId: "player-1",
          revealIsAuthorRevealed: true,
          revealVersion: 2,
        },
        clearsShown: false,
        shows: null,
        reveal: {
          version: 2,
          hostId: "player-1",
          isRunning: true,
          authorId: "player-1",
          isAuthorRevealed: true,
          isAnswerHidden: false,
          answersLeft: 1,
        },
      });
    });

    it.each([
      [
        "once its author is revealed",
        afterChange(SHOWING_ADA, adasMove(SHOWING_ADA, "reveal-author").change),
      ],
      [
        "when the answer being shown has been hidden",
        {
          ...SHOWING_ADA,
          places: SHOWING_ADA.places.map((place) =>
            place.player.id === "player-1"
              ? { ...place, answer: { ...place.answer, isHidden: true } }
              : place,
          ),
        },
      ],
      [
        "when the answer being shown has gone with its author",
        {
          ...SHOWING_ADA,
          places: SHOWING_ADA.places.filter(
            (place) => place.player.id !== "player-1",
          ),
        },
      ],
      ["while it shows no answer", ALL_SHOWN],
      ["before a reveal starts", ROOM],
    ])("changes nothing %s", (_, room) => {
      expect(adasMove(room, "reveal-author")).toEqual({
        refusal: null,
        change: null,
      });
    });
  });

  describe("showing the next answer", () => {
    const SHOWING_ADA = afterChange(
      ROOM,
      adasMove(ROOM, "start-reveal", [0]).change,
    );

    it.each([[0], [1], [7]])(
      "picks from answers neither shown nor hidden, whatever the random source gives, here %i",
      (value) => {
        const { change } = adasMove(SHOWING_ADA, "next-answer", [value]);

        expect(change).toMatchObject({
          clearsShown: false,
          shows: "player-3",
          reveal: {
            version: 2,
            hostId: "player-1",
            isRunning: true,
            authorId: "player-3",
            isAuthorRevealed: false,
            isAnswerHidden: false,
            answersLeft: 0,
          },
        });
      },
    );

    it("picks from answers given since the reveal started too", () => {
      const linusAnswered = afterAnswering(SHOWING_ADA, "player-2");

      expect(adasMove(linusAnswered, "next-answer", [0]).change).toMatchObject({
        shows: "player-2",
        reveal: { authorId: "player-2", answersLeft: 1 },
      });
    });

    it("shows no answer, and leaves nothing to show, once every answer has been shown", () => {
      const { change } = adasMove(SHOWING_LAST, "next-answer");

      expect(change).toMatchObject({
        clearsShown: false,
        shows: null,
        reveal: {
          version: 4,
          isRunning: true,
          authorId: null,
          isAuthorRevealed: false,
          isAnswerHidden: false,
          answersLeft: 0,
        },
      });
    });

    it("carries on with an answer given once every answer had been shown", () => {
      const linusAnswered = afterAnswering(ALL_SHOWN, "player-2");

      expect(adasMove(linusAnswered, "next-answer", [0]).change).toMatchObject({
        shows: "player-2",
        reveal: { authorId: "player-2", answersLeft: 0 },
      });
    });

    it("moves on from an answer hidden while it was shown", () => {
      const adaHidden = {
        ...SHOWING_ADA,
        places: SHOWING_ADA.places.map((place) =>
          place.player.id === "player-1"
            ? { ...place, answer: { ...place.answer, isHidden: true } }
            : place,
        ),
      };

      expect(adasMove(adaHidden, "next-answer", [0]).change).toMatchObject({
        shows: "player-3",
        reveal: { authorId: "player-3", answersLeft: 0 },
      });
    });

    it.each([
      ["once it shows no answer and none is left", ALL_SHOWN],
      ["before a reveal starts", ROOM],
    ])("changes nothing %s", (_, room) => {
      expect(adasMove(room, "next-answer", [0])).toEqual({
        refusal: null,
        change: null,
      });
    });
  });

  describe("ending the reveal", () => {
    it("stops it, clearing what it showed, so every answer is left for the next", () => {
      expect(adasMove(SHOWING_LAST, "end-reveal").change).toEqual({
        room: {
          hostId: "player-1",
          revealIsRunning: false,
          revealAuthorId: null,
          revealIsAuthorRevealed: false,
          revealVersion: 4,
        },
        clearsShown: true,
        shows: null,
        reveal: {
          version: 4,
          hostId: "player-1",
          isRunning: false,
          authorId: null,
          isAuthorRevealed: false,
          isAnswerHidden: false,
          answersLeft: 2,
        },
      });
    });

    it("changes nothing before a reveal starts", () => {
      expect(adasMove(ROOM, "end-reveal")).toEqual({
        refusal: null,
        change: null,
      });
    });
  });

  describe("taking over", () => {
    const SHOWING_ADA = afterChange(
      ROOM,
      adasMove(ROOM, "start-reveal", [0]).change,
    );

    it("makes the player host at the step the reveal is at, moving its version on", () => {
      expect(
        revealAfter(SHOWING_ADA, "take-over", {
          playerId: "player-2",
          fromVersion: 1,
        }).change,
      ).toEqual({
        room: {
          hostId: "player-2",
          revealIsRunning: true,
          revealAuthorId: "player-1",
          revealIsAuthorRevealed: false,
          revealVersion: 2,
        },
        clearsShown: false,
        shows: null,
        reveal: {
          version: 2,
          hostId: "player-2",
          isRunning: true,
          authorId: "player-1",
          isAuthorRevealed: false,
          isAnswerHidden: false,
          answersLeft: 1,
        },
      });
    });

    it("makes the player host before a reveal starts, leaving none running", () => {
      expect(
        revealAfter(ROOM, "take-over", {
          playerId: "player-2",
          fromVersion: 0,
        }).change.reveal,
      ).toEqual({
        version: 1,
        hostId: "player-2",
        isRunning: false,
        authorId: null,
        isAuthorRevealed: false,
        isAnswerHidden: false,
        answersLeft: 2,
      });
    });

    it("takes over a step whose answer has been hidden since, saying it's hidden", () => {
      const adaHidden = {
        ...SHOWING_ADA,
        places: SHOWING_ADA.places.map((place) =>
          place.player.id === "player-1"
            ? { ...place, answer: { ...place.answer, isHidden: true } }
            : place,
        ),
      };

      expect(
        revealAfter(adaHidden, "take-over", {
          playerId: "player-2",
          fromVersion: 1,
        }).change.reveal,
      ).toMatchObject({ authorId: "player-1", isAnswerHidden: true });
    });

    it("changes nothing when the host takes over", () => {
      expect(adasMove(SHOWING_ADA, "take-over")).toEqual({
        refusal: null,
        change: null,
      });
    });

    it("takes over and starts a reveal in one move, showing the answer the random source picks", () => {
      expect(
        revealAfter(ROOM, "host-reveal", {
          playerId: "player-2",
          fromVersion: 0,
          randomSource: randomSourceOf([1]),
        }).change,
      ).toEqual({
        room: {
          hostId: "player-2",
          revealIsRunning: true,
          revealAuthorId: "player-3",
          revealIsAuthorRevealed: false,
          revealVersion: 1,
        },
        clearsShown: true,
        shows: "player-3",
        reveal: {
          version: 1,
          hostId: "player-2",
          isRunning: true,
          authorId: "player-3",
          isAuthorRevealed: false,
          isAnswerHidden: false,
          answersLeft: 1,
        },
      });
    });

    it.each(NOTHING_TO_SHOW)(
      "refuses hosting a reveal with a 409, taking nothing over, in a room with %s",
      (_, places) => {
        expect(
          revealAfter({ ...ROOM, places }, "host-reveal", {
            playerId: "player-2",
            fromVersion: 0,
            randomSource: randomSourceOf([0]),
          }),
        ).toEqual({
          refusal: {
            status: 409,
            message: "There are no answers to show yet.",
          },
          change: null,
        });
      },
    );
  });

  describe("while nobody hosts", () => {
    /**
     * `room` once Ada, its host, has left it.
     *
     * @param {typeof ROOM} room
     */
    const afterAdaLeft = (room) => ({
      ...room,
      places: room.places.filter((place) => place.player.id !== "player-1"),
    });

    it.each([
      ["starts it", afterAdaLeft(ROOM), "start-reveal"],
      ["reveals the author", afterAdaLeft(SHOWING_LAST), "reveal-author"],
      ["shows the next answer", afterAdaLeft(SHOWING_LAST), "next-answer"],
      ["ends it", afterAdaLeft(SHOWING_LAST), "end-reveal"],
      ["takes it over", afterAdaLeft(SHOWING_LAST), "take-over"],
      [
        "starts it once its host is deleted",
        { ...ROOM, hostId: null },
        "start-reveal",
      ],
    ])("makes the player who %s its host", (_, room, move) => {
      const { change } = revealAfter(room, move, {
        playerId: "player-2",
        fromVersion: room.revealVersion,
        randomSource: randomSourceOf([0]),
      });

      expect(change.room.hostId).toBe("player-2");
      expect(change.reveal.hostId).toBe("player-2");
    });
  });

  describe("a move from a version that has passed", () => {
    const MOVES = [
      ["starting", "start-reveal"],
      ["revealing the author", "reveal-author"],
      ["showing the next answer", "next-answer"],
      ["ending", "end-reveal"],
    ];

    it.each(MOVES)("changes nothing when it's %s", (_, move) => {
      expect(
        revealAfter(SHOWING_LAST, move, {
          playerId: "player-1",
          fromVersion: 2,
          randomSource: randomSourceOf([0]),
        }),
      ).toEqual({ refusal: null, change: null });
    });

    it.each([
      ["taking over", "take-over"],
      ["hosting a reveal", "host-reveal"],
    ])("changes nothing when it's another player %s", (_, move) => {
      expect(
        revealAfter(SHOWING_LAST, move, {
          playerId: "player-2",
          fromVersion: 2,
          randomSource: randomSourceOf([0]),
        }),
      ).toEqual({ refusal: null, change: null });
    });

    it.each([
      ["a string", "3"],
      ["nothing", undefined],
    ])("changes nothing when its version is %s", (_, fromVersion) => {
      expect(
        revealAfter(SHOWING_LAST, "next-answer", {
          playerId: "player-1",
          fromVersion,
          randomSource: randomSourceOf([0]),
        }),
      ).toEqual({ refusal: null, change: null });
    });

    it("changes nothing, rather than being refused, when it's a start with nothing to show", () => {
      const nothingToShow = {
        ...ROOM,
        revealVersion: 1,
        places: [place("player-1", null)],
      };

      expect(
        revealAfter(nothingToShow, "start-reveal", {
          playerId: "player-1",
          fromVersion: 0,
        }),
      ).toEqual({ refusal: null, change: null });
    });
  });
});

describe("takenOverBy", () => {
  /** Ada's reveal, showing her own answer with its author hidden. */
  const ADAS_REVEAL = {
    version: 1,
    hostId: "player-1",
    isRunning: true,
    authorId: "player-1",
    isAuthorRevealed: false,
    isAnswerHidden: false,
    answersLeft: 1,
  };

  /**
   * The room as `viewerId` sees it while `reveal` runs. Only Ada has
   * answered.
   *
   * @param {string} viewerId
   * @param {typeof ADAS_REVEAL} reveal
   */
  const roomAsSeenBy = (viewerId, reveal) => ({
    id: "room-1",
    code: "k7m2qz",
    date: "2026-10-23",
    closesAt: new Date("2026-10-24T07:00:00.000Z"),
    isOpen: true,
    isFull: false,
    question: "What's your favorite way to unwind after work?",
    players: [
      ["player-1", "Ada Lovelace", "AL", "Reading in the garden"],
      ["guest-1", "Grace Hopper", "GH", null],
      ["player-2", "Linus", "LI", null],
    ].map(([id, displayName, initials, answer]) => ({
      id,
      displayName,
      initials,
      hasAnswered: answer !== null,
      answer,
      isHidden: false,
      isViewer: id === viewerId,
    })),
    viewerIsIn: true,
    viewerIsCreator: viewerId === "player-1",
    viewerAnswer: viewerId === "player-1" ? "Reading in the garden" : null,
    reveal,
  });

  /**
   * Who `viewerId` is told took the reveal over from them when the reveal
   * after a change to `revealBefore` reaches their screen.
   *
   * @param {string} viewerId
   * @param {Partial<typeof ADAS_REVEAL>} change
   * @param {typeof ADAS_REVEAL} [revealBefore]
   */
  const toldOf = (viewerId, change, revealBefore = ADAS_REVEAL) => {
    const before = roomAsSeenBy(viewerId, revealBefore);
    const after = roomAfterEvent(before, viewerId, {
      name: "reveal",
      data: { ...revealBefore, version: revealBefore.version + 1, ...change },
    });
    return takenOverBy(before, after);
  };

  it("tells the host who took the reveal over from them", () => {
    expect(toldOf("player-1", { hostId: "guest-1" })).toMatchObject({
      id: "guest-1",
      displayName: "Grace Hopper",
    });
  });

  it("tells the host who took over by hosting a reveal before one had started", () => {
    const beforeAnyReveal = {
      ...ADAS_REVEAL,
      isRunning: false,
      authorId: null,
    };

    expect(
      toldOf(
        "player-1",
        { hostId: "player-2", isRunning: true, authorId: "player-1" },
        beforeAnyReveal,
      ),
    ).toMatchObject({ id: "player-2", displayName: "Linus" });
  });

  it.each([
    ["the player who took over", "guest-1"],
    ["another player", "player-2"],
  ])("tells %s nothing", (_, viewerId) => {
    expect(toldOf(viewerId, { hostId: "guest-1" })).toBeNull();
  });

  it("tells the host nothing when they move the reveal on themselves", () => {
    expect(toldOf("player-1", { isAuthorRevealed: true })).toBeNull();
  });

  it("tells nobody anything when a player takes over while nobody hosts", () => {
    const nobodyHosting = { ...ADAS_REVEAL, hostId: null };

    expect(toldOf("guest-1", { hostId: "player-2" }, nobodyHosting)).toBeNull();
  });

  it("tells the host nothing of a take-over older than the reveal on their screen", () => {
    const before = roomAsSeenBy("player-1", { ...ADAS_REVEAL, version: 3 });
    const after = roomAfterEvent(before, "player-1", {
      name: "reveal",
      data: { ...ADAS_REVEAL, version: 2, hostId: "guest-1" },
    });

    expect(takenOverBy(before, after)).toBeNull();
  });
});
