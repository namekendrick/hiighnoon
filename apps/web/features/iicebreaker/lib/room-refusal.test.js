import { describe, expect, it } from "vitest";

import { roomRefusal } from "./room-refusal";

const CLOSES_AT = new Date("2026-10-24T07:00:00.000Z");
const BEFORE_CLOSING = new Date("2026-10-23T20:00:00.000Z");

/**
 * A room as read, with a place for each of `playerIds`, started by the first
 * of them, who hosts it.
 *
 * @param {string[]} playerIds
 */
const roomWith = (playerIds) => ({
  closesAt: CLOSES_AT,
  creatorId: playerIds[0],
  hostId: playerIds[0],
  places: playerIds.map((id) => ({ player: { id } })),
});

const CREATOR = "player-1";
const ROOM = roomWith([CREATOR, "guest-1"]);
const FULL_ROOM = roomWith(
  Array.from({ length: 50 }, (_, index) => `player-${index + 1}`),
);
const OUTSIDER = "guest-9";

const CLOSED = { status: 409, message: "This room has closed." };
const NOT_IN_ROOM = { status: 403, message: "You're not in this room." };
const NOT_CREATOR = {
  status: 403,
  message: "Only the room's creator can hide answers.",
};
const NOT_HOST = { status: 403, message: "Only the host can do that." };

const ACTIONS = [
  ["joining", "join"],
  ["answering", "answer"],
  ["leaving", "leave"],
  ["asking for live updates", "live-updates"],
];
const ACTIONS_BUT_JOINING = ACTIONS.filter(([, action]) => action !== "join");
const HIDING = [
  ["hiding an answer", "hide"],
  ["unhiding an answer", "unhide"],
];
const OPEN_AND_CLOSED = [
  ["an open", BEFORE_CLOSING],
  ["a closed", CLOSES_AT],
];
const HIDING_IN_OPEN_AND_CLOSED = HIDING.flatMap(([doing, action]) =>
  OPEN_AND_CLOSED.map(([room, moment]) => [doing, room, action, moment]),
);
const HOSTS_MOVES = [
  ["starting a reveal", "start-reveal"],
  ["revealing the author", "reveal-author"],
  ["showing the next answer", "next-answer"],
  ["ending a reveal", "end-reveal"],
];
const TAKING_OVER = [
  ["taking over the reveal", "take-over"],
  ["hosting a reveal", "host-reveal"],
];

describe("roomRefusal", () => {
  it.each([...ACTIONS, ...HIDING, ...HOSTS_MOVES, ...TAKING_OVER])(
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

  it.each(HIDING_IN_OPEN_AND_CLOSED)(
    "gives the room's creator no refusal for %s in %s room",
    (_, __, action, moment) => {
      expect(roomRefusal(ROOM, CREATOR, action, moment)).toBeNull();
    },
  );

  it.each(HIDING_IN_OPEN_AND_CLOSED)(
    "refuses %s in %s room with a 403 for another player in it",
    (_, __, action, moment) => {
      expect(roomRefusal(ROOM, "guest-1", action, moment)).toEqual(NOT_CREATOR);
    },
  );

  it.each(HIDING)(
    "refuses %s with a 403 for a player in a room whose creator has been deleted",
    (_, action) => {
      const room = { ...ROOM, creatorId: null };

      expect(roomRefusal(room, "guest-1", action, BEFORE_CLOSING)).toEqual(
        NOT_CREATOR,
      );
    },
  );

  it.each(HIDING_IN_OPEN_AND_CLOSED)(
    "refuses %s in %s room with a 403 for its creator once they've left it",
    (_, __, action, moment) => {
      const room = { ...roomWith(["guest-1"]), creatorId: CREATOR };

      expect(roomRefusal(room, CREATOR, action, moment)).toEqual(NOT_IN_ROOM);
    },
  );

  it.each(HIDING_IN_OPEN_AND_CLOSED)(
    "refuses %s in %s room with a 403 for a player without a place",
    (_, __, action, moment) => {
      expect(roomRefusal(ROOM, OUTSIDER, action, moment)).toEqual(NOT_IN_ROOM);
    },
  );

  describe("the host's moves", () => {
    const HOST = "player-1";
    const HOST_LEFT = { ...roomWith(["guest-1", "player-2"]), hostId: HOST };
    const HOST_DELETED = { ...ROOM, hostId: null };

    it.each(HOSTS_MOVES)("gives the host no refusal for %s", (_, action) => {
      expect(roomRefusal(ROOM, HOST, action, BEFORE_CLOSING)).toBeNull();
    });

    it.each(HOSTS_MOVES)(
      "refuses %s with a 403 for another player while the host holds a place",
      (_, action) => {
        expect(roomRefusal(ROOM, "guest-1", action, BEFORE_CLOSING)).toEqual(
          NOT_HOST,
        );
      },
    );

    it.each(HOSTS_MOVES)(
      "lets any player in the room do %s once the host has left it",
      (_, action) => {
        expect(
          roomRefusal(HOST_LEFT, "guest-1", action, BEFORE_CLOSING),
        ).toBeNull();
      },
    );

    it.each(HOSTS_MOVES)(
      "lets any player in the room do %s once the host has been deleted",
      (_, action) => {
        expect(
          roomRefusal(HOST_DELETED, "guest-1", action, BEFORE_CLOSING),
        ).toBeNull();
      },
    );

    it.each(HOSTS_MOVES)(
      "refuses %s in a closed room with a 409, even for the host",
      (_, action) => {
        expect(roomRefusal(ROOM, HOST, action, CLOSES_AT)).toEqual(CLOSED);
      },
    );

    it.each(HOSTS_MOVES)(
      "refuses %s with a 403 for a player without a place, even while nobody hosts",
      (_, action) => {
        expect(
          roomRefusal(HOST_DELETED, OUTSIDER, action, BEFORE_CLOSING),
        ).toEqual(NOT_IN_ROOM);
      },
    );
  });

  describe("taking over", () => {
    const HOST_LEFT = { ...roomWith(["guest-1", "player-2"]), hostId: CREATOR };

    it.each(TAKING_OVER)(
      "gives a player in an open room no refusal for %s while the host holds a place",
      (_, action) => {
        expect(roomRefusal(ROOM, "guest-1", action, BEFORE_CLOSING)).toBeNull();
      },
    );

    it.each(TAKING_OVER)(
      "gives a player in an open room no refusal for %s once the host has left it",
      (_, action) => {
        expect(
          roomRefusal(HOST_LEFT, "player-2", action, BEFORE_CLOSING),
        ).toBeNull();
      },
    );

    it.each(TAKING_OVER)(
      "refuses %s in a closed room with a 409, even for a player in it",
      (_, action) => {
        expect(roomRefusal(ROOM, "guest-1", action, CLOSES_AT)).toEqual(CLOSED);
      },
    );

    it.each(TAKING_OVER)(
      "refuses %s with a 403 for a player without a place",
      (_, action) => {
        expect(roomRefusal(ROOM, OUTSIDER, action, BEFORE_CLOSING)).toEqual(
          NOT_IN_ROOM,
        );
      },
    );

    describe("once another player has taken the reveal over", () => {
      const TAKEN_OVER = { ...ROOM, hostId: "guest-1" };

      it.each(HIDING)("leaves %s to the room's creator", (_, action) => {
        expect(
          roomRefusal(TAKEN_OVER, CREATOR, action, BEFORE_CLOSING),
        ).toBeNull();
      });

      it.each(HIDING)("refuses %s with a 403 for the host", (_, action) => {
        expect(
          roomRefusal(TAKEN_OVER, "guest-1", action, BEFORE_CLOSING),
        ).toEqual(NOT_CREATOR);
      });

      it.each(HOSTS_MOVES)(
        "refuses %s with a 403 for the room's creator",
        (_, action) => {
          expect(
            roomRefusal(TAKEN_OVER, CREATOR, action, BEFORE_CLOSING),
          ).toEqual(NOT_HOST);
        },
      );
    });
  });
});
