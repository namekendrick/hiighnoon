import { describe, expect, it } from "vitest";

import { revealShowing } from "./reveal";
import { needsReadAgain, roomAfterEvent } from "./room-events";

const VIEWER = "guest-1";

/** The room as Grace, the viewer, sees it. Ada started it. */
const ROOM = {
  id: "room-1",
  code: "k7m2qz",
  date: "2026-10-23",
  closesAt: new Date("2026-10-24T07:00:00.000Z"),
  isOpen: true,
  isFull: false,
  question: "What's your favorite way to unwind after work?",
  players: [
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
  ],
  viewerIsIn: true,
  viewerIsCreator: false,
  viewerAnswer: "A long walk,\nthen a longer bath",
  reveal: {
    version: 0,
    hostId: "player-1",
    isRunning: false,
    authorId: null,
    isAuthorRevealed: false,
    isAnswerHidden: false,
    answersLeft: 2,
  },
};

/** The same room while Ada's reveal shows her own answer. */
const SHOWING_ADA = {
  ...ROOM,
  reveal: {
    version: 1,
    hostId: "player-1",
    isRunning: true,
    authorId: "player-1",
    isAuthorRevealed: false,
    isAnswerHidden: false,
    answersLeft: 1,
  },
};

/**
 * The room as another of its players sees it. Nothing in it is hidden, so they
 * read every answer, as Grace does.
 *
 * @param {string} viewerId
 */
const roomAsSeenBy = (viewerId) => ({
  ...ROOM,
  players: ROOM.players.map((player) => ({
    ...player,
    isViewer: player.id === viewerId,
  })),
  viewerIsCreator: viewerId === "player-1",
  viewerAnswer:
    ROOM.players.find((player) => player.id === viewerId)?.answer ?? null,
});

/**
 * Grace's row in `room`.
 *
 * @param {typeof ROOM} room
 */
const gracesRowIn = (room) =>
  room.players.find((player) => player.id === "guest-1");

describe("roomAfterEvent", () => {
  describe("joined", () => {
    const JOINED = {
      name: "joined",
      data: { playerId: "player-3", displayName: "Margaret Hamilton" },
    };

    it("adds the player at the end, with their initials and no answer", () => {
      expect(roomAfterEvent(ROOM, VIEWER, JOINED).players).toEqual([
        ...ROOM.players,
        {
          id: "player-3",
          displayName: "Margaret Hamilton",
          initials: "MH",
          hasAnswered: false,
          answer: null,
          isHidden: false,
          isViewer: false,
        },
      ]);
    });

    it("changes nothing when it repeats", () => {
      const joinedOnce = roomAfterEvent(ROOM, VIEWER, JOINED);

      expect(roomAfterEvent(joinedOnce, VIEWER, JOINED)).toEqual(joinedOnce);
    });

    it("puts the viewer in the room when they've joined in another tab", () => {
      const asMargaretSeesIt = {
        ...ROOM,
        players: ROOM.players.map((player) => ({ ...player, isViewer: false })),
        viewerIsIn: false,
        viewerAnswer: null,
      };
      const room = roomAfterEvent(asMargaretSeesIt, "player-3", JOINED);

      expect(room.viewerIsIn).toBe(true);
      expect(room.players.at(-1)).toMatchObject({
        id: "player-3",
        isViewer: true,
      });
    });
  });

  describe("answered", () => {
    const ANSWERED = { name: "answered", data: { playerId: "player-2" } };

    it("marks the player answered", () => {
      const room = roomAfterEvent(ROOM, VIEWER, ANSWERED);

      expect(room.players.map((player) => player.hasAnswered)).toEqual([
        true,
        true,
        true,
      ]);
    });

    it("changes nothing when it repeats", () => {
      const answeredOnce = roomAfterEvent(ROOM, VIEWER, ANSWERED);

      expect(roomAfterEvent(answeredOnce, VIEWER, ANSWERED)).toEqual(
        answeredOnce,
      );
    });
  });

  describe("left", () => {
    it("removes the player", () => {
      const room = roomAfterEvent(ROOM, VIEWER, {
        name: "left",
        data: { playerId: "player-1" },
      });

      expect(room.players.map((player) => player.id)).toEqual([
        "guest-1",
        "player-2",
      ]);
    });

    it("leaves the viewer out of the room, reading no answer, when they've left in another tab", () => {
      const room = roomAfterEvent(ROOM, VIEWER, {
        name: "left",
        data: { playerId: VIEWER },
      });

      expect(room).toMatchObject({
        viewerIsIn: false,
        viewerAnswer: null,
      });
      expect(
        room.players.map(({ id, hasAnswered, answer }) => ({
          id,
          hasAnswered,
          answer,
        })),
      ).toEqual([
        { id: "player-1", hasAnswered: true, answer: null },
        { id: "player-2", hasAnswered: false, answer: null },
      ]);
    });

    it("gives the viewer no reveal once they've left in another tab", () => {
      const room = roomAfterEvent(SHOWING_ADA, VIEWER, {
        name: "left",
        data: { playerId: VIEWER },
      });

      expect(room.reveal).toBeNull();
    });

    it("shows the answer a reveal is showing as gone once its author leaves", () => {
      const room = roomAfterEvent(SHOWING_ADA, VIEWER, {
        name: "left",
        data: { playerId: "player-1" },
      });

      expect(revealShowing(room)).toEqual({ kind: "gone" });
    });

    it("leaves the room's creator neither its creator nor told what's hidden when they've left in another tab", () => {
      const hidden = roomAfterEvent(roomAsSeenBy("player-1"), "player-1", {
        name: "hidden",
        data: { playerId: "guest-1" },
      });
      const room = roomAfterEvent(hidden, "player-1", {
        name: "left",
        data: { playerId: "player-1" },
      });

      expect(room.viewerIsCreator).toBe(false);
      expect(
        room.players.map(({ id, answer, isHidden }) => ({
          id,
          answer,
          isHidden,
        })),
      ).toEqual([
        { id: "guest-1", answer: null, isHidden: false },
        { id: "player-2", answer: null, isHidden: false },
      ]);
    });
  });

  describe("hidden", () => {
    const HIDDEN = { name: "hidden", data: { playerId: "guest-1" } };

    it("takes the answer's text away from another player, with no sign it's hidden", () => {
      const room = roomAfterEvent(roomAsSeenBy("player-2"), "player-2", HIDDEN);

      expect(gracesRowIn(room)).toMatchObject({
        hasAnswered: true,
        answer: null,
        isHidden: false,
      });
    });

    it.each([
      ["the room's creator", "player-1"],
      ["its author", "guest-1"],
    ])("leaves %s reading the answer, marked hidden", (_, viewerId) => {
      const room = roomAfterEvent(roomAsSeenBy(viewerId), viewerId, HIDDEN);

      expect(gracesRowIn(room)).toMatchObject({
        answer: "A long walk,\nthen a longer bath",
        isHidden: true,
      });
    });

    it("leaves its author their own answer", () => {
      expect(roomAfterEvent(ROOM, VIEWER, HIDDEN).viewerAnswer).toBe(
        "A long walk,\nthen a longer bath",
      );
    });

    it.each([
      ["another player", "guest-1"],
      ["the room's creator", "player-1"],
    ])(
      "shows the answer a reveal is showing as hidden to %s once it's hidden",
      (_, viewerId) => {
        const room = roomAfterEvent(
          { ...roomAsSeenBy(viewerId), reveal: SHOWING_ADA.reveal },
          viewerId,
          { name: "hidden", data: { playerId: "player-1" } },
        );

        expect(revealShowing(room)).toEqual({ kind: "hidden" });
      },
    );

    it("tells the room's reveal that the answer it shows has been hidden", () => {
      const room = roomAfterEvent(SHOWING_ADA, VIEWER, {
        name: "hidden",
        data: { playerId: "player-1" },
      });

      expect(room.reveal).toEqual({
        ...SHOWING_ADA.reveal,
        isAnswerHidden: true,
      });
    });

    it("leaves the room's reveal as it was when an answer it isn't showing is hidden", () => {
      expect(roomAfterEvent(SHOWING_ADA, VIEWER, HIDDEN).reveal).toEqual(
        SHOWING_ADA.reveal,
      );
    });

    it.each([
      ["another player", "player-2"],
      ["the room's creator", "player-1"],
    ])("changes nothing for %s when it repeats", (_, viewerId) => {
      const hiddenOnce = roomAfterEvent(
        roomAsSeenBy(viewerId),
        viewerId,
        HIDDEN,
      );

      expect(roomAfterEvent(hiddenOnce, viewerId, HIDDEN)).toEqual(hiddenOnce);
    });
  });

  describe("unhidden", () => {
    const HIDDEN = { name: "hidden", data: { playerId: "guest-1" } };
    const UNHIDDEN = { name: "unhidden", data: { playerId: "guest-1" } };

    it.each([
      ["the room's creator", "player-1"],
      ["its author", "guest-1"],
    ])("stops marking the answer hidden for %s", (_, viewerId) => {
      const hidden = roomAfterEvent(roomAsSeenBy(viewerId), viewerId, HIDDEN);
      const room = roomAfterEvent(hidden, viewerId, UNHIDDEN);

      expect(gracesRowIn(room)).toMatchObject({
        answer: "A long walk,\nthen a longer bath",
        isHidden: false,
      });
    });

    it("changes nothing for another player, who gets the text only from a read", () => {
      const hidden = roomAfterEvent(
        roomAsSeenBy("player-2"),
        "player-2",
        HIDDEN,
      );

      expect(roomAfterEvent(hidden, "player-2", UNHIDDEN)).toEqual(hidden);
    });

    it("shows another player the answer a reveal shows as waiting for its text, no longer hidden, once it's unhidden", () => {
      const hiddenWhileShown = roomAfterEvent(
        { ...roomAsSeenBy("player-2"), reveal: SHOWING_ADA.reveal },
        "player-2",
        { name: "hidden", data: { playerId: "player-1" } },
      );
      const room = roomAfterEvent(hiddenWhileShown, "player-2", {
        name: "unhidden",
        data: { playerId: "player-1" },
      });

      expect(revealShowing(room)).toEqual({ kind: "waiting" });
    });
  });

  describe("reveal", () => {
    it("replaces the room's reveal with a newer one", () => {
      expect(
        roomAfterEvent(ROOM, VIEWER, {
          name: "reveal",
          data: SHOWING_ADA.reveal,
        }),
      ).toEqual(SHOWING_ADA);
    });

    it.each([
      ["older than the room's", ROOM.reveal],
      ["the room's own, repeated", SHOWING_ADA.reveal],
    ])("changes nothing when the reveal it carries is %s", (_, reveal) => {
      expect(
        roomAfterEvent(SHOWING_ADA, VIEWER, { name: "reveal", data: reveal }),
      ).toEqual(SHOWING_ADA);
    });

    it("doesn't bring back a host who has left the room when it repeats", () => {
      const adaLeft = roomAfterEvent(SHOWING_ADA, VIEWER, {
        name: "left",
        data: { playerId: "player-1" },
      });
      // The read that follows gives the reveal no host, without moving its
      // version on.
      const read = { ...adaLeft, reveal: { ...adaLeft.reveal, hostId: null } };

      expect(
        roomAfterEvent(read, VIEWER, {
          name: "reveal",
          data: SHOWING_ADA.reveal,
        }),
      ).toEqual(read);
    });

    it("shows an answer it reveals before the viewer has read it as waiting for its text, not hidden", () => {
      // Linus has just answered, and his answer's text comes only with a read.
      const linusAnswered = roomAfterEvent(ROOM, VIEWER, {
        name: "answered",
        data: { playerId: "player-2" },
      });
      const room = roomAfterEvent(linusAnswered, VIEWER, {
        name: "reveal",
        data: { ...SHOWING_ADA.reveal, version: 2, authorId: "player-2" },
      });

      expect(revealShowing(room)).toEqual({ kind: "waiting" });
    });

    it("gives no reveal to a viewer who has left the room in another tab", () => {
      const left = roomAfterEvent(ROOM, VIEWER, {
        name: "left",
        data: { playerId: VIEWER },
      });

      expect(
        roomAfterEvent(left, VIEWER, {
          name: "reveal",
          data: SHOWING_ADA.reveal,
        }).reveal,
      ).toBeNull();
    });
  });

  describe("whether the room is full", () => {
    /**
     * A room Player 1 is in, with `count` players.
     *
     * @param {number} count
     */
    const roomWithPlayers = (count) => ({
      ...ROOM,
      isFull: count >= 50,
      players: Array.from({ length: count }, (_, index) => ({
        id: `player-${index + 1}`,
        displayName: `Player ${index + 1}`,
        initials: "PL",
        hasAnswered: false,
        isViewer: index === 0,
      })),
      viewerAnswer: null,
    });

    it("is full once a 50th player joins", () => {
      const room = roomAfterEvent(roomWithPlayers(49), "player-1", {
        name: "joined",
        data: { playerId: "player-50", displayName: "Player 50" },
      });

      expect(room.isFull).toBe(true);
    });

    it("isn't full once a player leaves a full room", () => {
      const room = roomAfterEvent(roomWithPlayers(50), "player-1", {
        name: "left",
        data: { playerId: "player-50" },
      });

      expect(room.isFull).toBe(false);
    });
  });

  it.each([["answered"], ["left"], ["hidden"], ["unhidden"]])(
    "changes nothing when a player the room doesn't list has %s",
    (name) => {
      const event = { name, data: { playerId: "player-9" } };

      expect(roomAfterEvent(ROOM, VIEWER, event)).toEqual(ROOM);
    },
  );

  it("changes nothing for a kind of event it doesn't know", () => {
    const event = { name: "revealed", data: { playerId: "player-1" } };

    expect(roomAfterEvent(ROOM, VIEWER, event)).toEqual(ROOM);
  });
});

describe("needsReadAgain", () => {
  /**
   * Whether Grace's screen reads the room again once `event` reaches it and is
   * applied to `room`.
   *
   * @param {{ name: string, data: object }} event
   * @param {typeof ROOM} [room]
   */
  const readsAgainAfter = (event, room = ROOM) =>
    needsReadAgain(roomAfterEvent(room, VIEWER, event), event);

  it("reads the room again after an answer, which only a read brings", () => {
    expect(
      readsAgainAfter({ name: "answered", data: { playerId: "player-2" } }),
    ).toBe(true);
  });

  it.each([["hidden"], ["unhidden"]])(
    "reads the room again once an answer is %s, so what each viewer reads comes from the server",
    (name) => {
      expect(readsAgainAfter({ name, data: { playerId: "guest-1" } })).toBe(
        true,
      );
    },
  );

  it("reads the room again after a leave, which can leave nobody hosting the reveal or take the answer it shows", () => {
    expect(
      readsAgainAfter({ name: "left", data: { playerId: "player-1" } }),
    ).toBe(true);
  });

  it("reads the room again for a reveal showing an answer the viewer has no text for", () => {
    // Linus has just answered, and his answer's text comes only with a read.
    const linusAnswered = roomAfterEvent(ROOM, VIEWER, {
      name: "answered",
      data: { playerId: "player-2" },
    });
    const showingLinus = {
      name: "reveal",
      data: { ...SHOWING_ADA.reveal, version: 2, authorId: "player-2" },
    };

    expect(readsAgainAfter(showingLinus, linusAnswered)).toBe(true);
  });

  it.each([
    ["an answer the viewer reads", SHOWING_ADA.reveal],
    [
      "no answer, as once every answer has been shown",
      { ...SHOWING_ADA.reveal, version: 2, authorId: null, answersLeft: 0 },
    ],
  ])("doesn't read the room again for a reveal showing %s", (_, reveal) => {
    expect(readsAgainAfter({ name: "reveal", data: reveal })).toBe(false);
  });

  it("doesn't read the room again after a join", () => {
    expect(
      readsAgainAfter({
        name: "joined",
        data: { playerId: "player-3", displayName: "Margaret Hamilton" },
      }),
    ).toBe(false);
  });
});
