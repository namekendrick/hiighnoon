import { describe, expect, it } from "vitest";

import { roomAfterEvent } from "./room-events";

const VIEWER = "guest-1";

/** The room as Grace, the viewer, sees it. */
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
  ],
  viewerIsIn: true,
  viewerAnswer: "A long walk,\nthen a longer bath",
};

describe("roomAfterEvent", () => {
  describe("joined", () => {
    const JOINED = {
      name: "joined",
      data: { playerId: "player-3", displayName: "Margaret Hamilton" },
    };

    it("adds the player at the end, with their initials", () => {
      expect(roomAfterEvent(ROOM, VIEWER, JOINED).players).toEqual([
        ...ROOM.players,
        {
          id: "player-3",
          displayName: "Margaret Hamilton",
          initials: "MH",
          hasAnswered: false,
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

    it("leaves the viewer out of the room when they've left in another tab", () => {
      const room = roomAfterEvent(ROOM, VIEWER, {
        name: "left",
        data: { playerId: VIEWER },
      });

      expect(room).toMatchObject({
        viewerIsIn: false,
        viewerAnswer: null,
      });
      expect(room.players.map((player) => player.id)).toEqual([
        "player-1",
        "player-2",
      ]);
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

  it.each([["answered"], ["left"]])(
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
