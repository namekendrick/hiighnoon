import { describe, expect, it } from "vitest";

import { announcementsBetween } from "./room-announcements";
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
  ],
  viewerIsIn: true,
  viewerAnswer: null,
};

/**
 * What's announced to the viewer when `event` reaches their room.
 *
 * @param {{ name: string, data: object }} event
 */
const announcedFor = (event) =>
  announcementsBetween(ROOM, roomAfterEvent(ROOM, VIEWER, event));

describe("announcementsBetween", () => {
  it("announces a player who joined", () => {
    expect(
      announcedFor({
        name: "joined",
        data: { playerId: "player-3", displayName: "Margaret Hamilton" },
      }),
    ).toEqual(["Margaret Hamilton joined the room."]);
  });

  it("announces a player who answered", () => {
    expect(
      announcedFor({ name: "answered", data: { playerId: "player-2" } }),
    ).toEqual(["Linus answered."]);
  });

  it.each([
    ["answers again", { name: "answered", data: { playerId: "player-1" } }],
    ["leaves", { name: "left", data: { playerId: "player-1" } }],
  ])("announces nothing when a player %s", (_, event) => {
    expect(announcedFor(event)).toEqual([]);
  });

  it("announces nothing the viewer did themselves", () => {
    expect(
      announcedFor({ name: "answered", data: { playerId: VIEWER } }),
    ).toEqual([]);
  });
});
