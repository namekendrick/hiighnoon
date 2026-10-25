import { describe, expect, it } from "vitest";

import { playersWithPresence } from "./room-presence";

/** The room's players as Grace, the viewer, sees them. */
const PLAYERS = [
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
    hasAnswered: false,
    isViewer: true,
  },
  {
    id: "player-2",
    displayName: "Linus",
    initials: "LI",
    hasAnswered: false,
    isViewer: false,
  },
];

describe("playersWithPresence", () => {
  it("marks the players who have the room open as here, and nobody else", () => {
    expect(playersWithPresence(PLAYERS, ["guest-1", "player-2"])).toEqual([
      {
        id: "player-1",
        displayName: "Ada Lovelace",
        initials: "AL",
        hasAnswered: true,
        isViewer: false,
        isHere: false,
      },
      {
        id: "guest-1",
        displayName: "Grace Hopper",
        initials: "GH",
        hasAnswered: false,
        isViewer: true,
        isHere: true,
      },
      {
        id: "player-2",
        displayName: "Linus",
        initials: "LI",
        hasAnswered: false,
        isViewer: false,
        isHere: true,
      },
    ]);
  });

  it("changes nothing for a present client the room doesn't list", () => {
    expect(playersWithPresence(PLAYERS, ["guest-1", "player-3"])).toEqual(
      playersWithPresence(PLAYERS, ["guest-1"]),
    );
  });

  it.each([
    ["nobody is present", []],
    ["only other players are present", ["player-1", "player-2"]],
  ])(
    "marks nobody either way while the viewer isn't present: %s",
    (_case, presentIds) => {
      expect(
        playersWithPresence(PLAYERS, presentIds).map(({ isHere }) => isHere),
      ).toEqual([null, null, null]);
    },
  );
});
