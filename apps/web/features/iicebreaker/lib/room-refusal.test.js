import { describe, expect, it } from "vitest";

import { roomRefusal } from "./room-refusal";

const CLOSES_AT = new Date("2026-10-24T07:00:00.000Z");
const BEFORE_CLOSING = new Date("2026-10-23T20:00:00.000Z");

/**
 * A room as read, with a place for each of `playerIds`.
 *
 * @param {string[]} playerIds
 */
const roomWith = (playerIds) => ({
  closesAt: CLOSES_AT,
  places: playerIds.map((id) => ({ player: { id } })),
});

const ROOM = roomWith(["player-1", "guest-1"]);
const FULL_ROOM = roomWith(
  Array.from({ length: 50 }, (_, index) => `player-${index + 1}`),
);
const OUTSIDER = "guest-9";

const CLOSED = { status: 409, message: "This room has closed." };
const NOT_IN_ROOM = { status: 403, message: "You're not in this room." };

const ACTIONS = [
  ["joining", "join"],
  ["answering", "answer"],
  ["leaving", "leave"],
  ["asking for live updates", "live-updates"],
];
const ACTIONS_BUT_JOINING = ACTIONS.filter(([, action]) => action !== "join");

describe("roomRefusal", () => {
  it.each(ACTIONS)(
    "refuses %s with a 404 when no room has the code",
    (_, action) => {
      expect(roomRefusal(null, "player-1", action, BEFORE_CLOSING)).toEqual({
        status: 404,
        message: "We couldn't find that room.",
      });
    },
  );

  it.each(ACTIONS)(
    "refuses %s in a closed room with a 409, even for a player in it",
    (_, action) => {
      expect(roomRefusal(ROOM, "player-1", action, CLOSES_AT)).toEqual(CLOSED);
    },
  );

  it.each(ACTIONS)(
    "refuses %s in a closed room with a 409 before checking whether it's full or the player has a place",
    (_, action) => {
      expect(roomRefusal(FULL_ROOM, OUTSIDER, action, CLOSES_AT)).toEqual(
        CLOSED,
      );
    },
  );

  it.each(ACTIONS)(
    "gives a player in an open room no refusal for %s",
    (_, action) => {
      expect(roomRefusal(ROOM, "guest-1", action, BEFORE_CLOSING)).toBeNull();
    },
  );

  it("lets a player join an open room that isn't full", () => {
    expect(roomRefusal(ROOM, OUTSIDER, "join", BEFORE_CLOSING)).toBeNull();
  });

  it("refuses joining a full room with a 409 for a player who isn't in it", () => {
    expect(roomRefusal(FULL_ROOM, OUTSIDER, "join", BEFORE_CLOSING)).toEqual({
      status: 409,
      message: "This room is full.",
    });
  });

  it("lets a player already in a full room join it", () => {
    expect(
      roomRefusal(FULL_ROOM, "player-50", "join", BEFORE_CLOSING),
    ).toBeNull();
  });

  it.each(ACTIONS_BUT_JOINING)(
    "refuses %s with a 403 for a player without a place",
    (_, action) => {
      expect(roomRefusal(ROOM, OUTSIDER, action, BEFORE_CLOSING)).toEqual(
        NOT_IN_ROOM,
      );
    },
  );

  it.each(ACTIONS_BUT_JOINING)(
    "refuses %s in a full room with a 403 for a player without a place",
    (_, action) => {
      expect(roomRefusal(FULL_ROOM, OUTSIDER, action, BEFORE_CLOSING)).toEqual(
        NOT_IN_ROOM,
      );
    },
  );
});
