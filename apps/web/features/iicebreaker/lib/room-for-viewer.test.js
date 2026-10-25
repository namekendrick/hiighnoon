import { describe, expect, it } from "vitest";

import { roomForViewer } from "./room-for-viewer";

const CLOSES_AT = new Date("2026-10-24T07:00:00.000Z");
const BEFORE_CLOSING = new Date("2026-10-23T20:00:00.000Z");

// As read for Grace: only her own answer comes with its text.
const ROOM = {
  id: "room-1",
  code: "k7m2qz",
  date: "2026-10-23",
  closesAt: CLOSES_AT,
  question: { text: "What's your favorite way to unwind after work?" },
  places: [
    {
      player: { id: "player-1", displayName: "Ada Lovelace" },
      answer: { text: null },
    },
    {
      player: { id: "guest-1", displayName: "Grace Hopper" },
      answer: { text: "A long walk,\nthen a longer bath" },
    },
    { player: { id: "player-2", displayName: "Linus" }, answer: null },
  ],
};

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
        isViewer: false,
      },
      {
        id: "guest-1",
        displayName: "Grace Hopper",
        initials: "GH",
        hasAnswered: true,
        isViewer: true,
      },
      {
        id: "player-2",
        displayName: "Linus",
        initials: "LI",
        hasAnswered: false,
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
});
