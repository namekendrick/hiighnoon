import { describe, expect, it } from "vitest";

import {
  announcementsBetween,
  revealAnnouncementsBetween,
} from "./room-announcements";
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
      isHidden: false,
      isViewer: false,
    },
    {
      id: "guest-1",
      displayName: "Grace Hopper",
      initials: "GH",
      hasAnswered: false,
      isHidden: false,
      isViewer: true,
    },
    {
      id: "player-2",
      displayName: "Linus",
      initials: "LI",
      hasAnswered: false,
      isHidden: false,
      isViewer: false,
    },
  ],
  viewerIsIn: true,
  viewerIsCreator: false,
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

  describe("hiding", () => {
    /** The room once Grace has answered. */
    const ANSWERED = {
      ...ROOM,
      players: ROOM.players.map((player) =>
        player.isViewer
          ? { ...player, hasAnswered: true, answer: "A long walk" }
          : player,
      ),
      viewerAnswer: "A long walk",
    };
    const HIDDEN = { name: "hidden", data: { playerId: VIEWER } };

    it("tells an answer's author when the room's creator hides it", () => {
      expect(
        announcementsBetween(
          ANSWERED,
          roomAfterEvent(ANSWERED, VIEWER, HIDDEN),
        ),
      ).toEqual(["The room's creator hid your answer."]);
    });

    it("tells an answer's author when the room's creator unhides it", () => {
      const hidden = roomAfterEvent(ANSWERED, VIEWER, HIDDEN);
      const unhidden = roomAfterEvent(hidden, VIEWER, {
        name: "unhidden",
        data: { playerId: VIEWER },
      });

      expect(announcementsBetween(hidden, unhidden)).toEqual([
        "The room's creator unhid your answer.",
      ]);
    });

    it.each([
      ["their own answer", VIEWER],
      ["another player's answer", "player-1"],
    ])(
      "announces nothing to the room's creator, who hid %s themselves",
      (_, authorId) => {
        const asCreator = { ...ANSWERED, viewerIsCreator: true };
        const event = { name: "hidden", data: { playerId: authorId } };

        expect(
          announcementsBetween(
            asCreator,
            roomAfterEvent(asCreator, VIEWER, event),
          ),
        ).toEqual([]);
      },
    );

    it("announces nothing to other players when an answer is hidden", () => {
      expect(
        announcedFor({ name: "hidden", data: { playerId: "player-1" } }),
      ).toEqual([]);
    });
  });
});

describe("revealAnnouncementsBetween", () => {
  /**
   * The room as Grace sees it while she follows Ada's reveal, which shows
   * Ada's answer with its author hidden.
   */
  const FOLLOWING = {
    ...ROOM,
    players: [
      { ...ROOM.players[0], answer: "Reading in the garden" },
      { ...ROOM.players[1], hasAnswered: true, answer: "A long walk" },
      { ...ROOM.players[2], answer: null },
    ],
    viewerAnswer: "A long walk",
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
   * `room` once Ada moves its reveal on to `step`.
   *
   * @param {typeof FOLLOWING} room
   * @param {Partial<typeof FOLLOWING.reveal>} step
   */
  const afterStep = (room, step) =>
    roomAfterEvent(room, VIEWER, {
      name: "reveal",
      data: { ...room.reveal, version: room.reveal.version + 1, ...step },
    });

  it("announces the answer the reveal shows next", () => {
    const next = afterStep(FOLLOWING, { authorId: "guest-1", answersLeft: 0 });

    expect(revealAnnouncementsBetween(FOLLOWING, next)).toEqual([
      "A long walk",
    ]);
  });

  it("announces who wrote the answer once the host reveals them", () => {
    const revealed = afterStep(FOLLOWING, { isAuthorRevealed: true });

    expect(revealAnnouncementsBetween(FOLLOWING, revealed)).toEqual([
      "Written by Ada Lovelace",
    ]);
  });

  it("announces when every answer has been shown", () => {
    const showingLast = afterStep(FOLLOWING, {
      authorId: "guest-1",
      answersLeft: 0,
    });
    const allShown = afterStep(showingLast, { authorId: null });

    expect(revealAnnouncementsBetween(showingLast, allShown)).toEqual([
      "You've seen all the answers.",
    ]);
  });

  it("announces the reveal ending", () => {
    const ended = afterStep(FOLLOWING, {
      isRunning: false,
      authorId: null,
      answersLeft: 2,
    });

    expect(revealAnnouncementsBetween(FOLLOWING, ended)).toEqual([
      "The reveal has ended.",
    ]);
  });

  it("announces nothing when the answer shown is edited, which updates in place", () => {
    const edited = {
      ...FOLLOWING,
      players: FOLLOWING.players.map((player) =>
        player.id === "player-1"
          ? { ...player, answer: "Reading in the garden, with tea" }
          : player,
      ),
    };

    expect(revealAnnouncementsBetween(FOLLOWING, edited)).toEqual([]);
  });

  it("announces an answer when its text arrives after the step that shows it", () => {
    const linusAnswered = roomAfterEvent(FOLLOWING, VIEWER, {
      name: "answered",
      data: { playerId: "player-2" },
    });
    const showingLinus = afterStep(linusAnswered, { authorId: "player-2" });
    const read = {
      ...showingLinus,
      players: showingLinus.players.map((player) =>
        player.id === "player-2" ? { ...player, answer: "Chess" } : player,
      ),
    };

    expect(revealAnnouncementsBetween(showingLinus, read)).toEqual(["Chess"]);
  });

  it("announces who took the reveal over", () => {
    const takenOver = afterStep(FOLLOWING, { hostId: "player-2" });

    expect(revealAnnouncementsBetween(FOLLOWING, takenOver)).toEqual([
      "Linus took over the reveal.",
    ]);
  });

  it("announces who took the reveal over while nobody hosted it, before the answer they show next", () => {
    const nobodyHosting = {
      ...FOLLOWING,
      reveal: { ...FOLLOWING.reveal, hostId: null },
    };
    const next = afterStep(nobodyHosting, {
      hostId: "player-2",
      authorId: "guest-1",
      answersLeft: 0,
    });

    expect(revealAnnouncementsBetween(nobodyHosting, next)).toEqual([
      "Linus took over the reveal.",
      "A long walk",
    ]);
  });

  it("announces nothing to the player who took the reveal over", () => {
    const takenOver = afterStep(FOLLOWING, { hostId: VIEWER });

    expect(revealAnnouncementsBetween(FOLLOWING, takenOver)).toEqual([]);
  });

  it("leaves the host the reveal was taken from to their own notice", () => {
    const gracesReveal = {
      ...FOLLOWING,
      reveal: { ...FOLLOWING.reveal, hostId: VIEWER },
    };
    const takenOver = afterStep(gracesReveal, { hostId: "player-2" });

    expect(revealAnnouncementsBetween(gracesReveal, takenOver)).toEqual([]);
  });

  it("leaves a room that closes during the reveal to announce it has closed", () => {
    const closed = { ...FOLLOWING, isOpen: false, reveal: null };

    expect(revealAnnouncementsBetween(FOLLOWING, closed)).toEqual([]);
  });
});
