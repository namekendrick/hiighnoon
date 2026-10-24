import { describe, expect, it } from "vitest";

import { isRegistered, playerFromSession } from "./player-from-session";

const EXPIRES_AT = new Date("2027-04-21T00:00:00.000Z");

describe("playerFromSession", () => {
  it("gives a guest with no email for a guest session", () => {
    const session = {
      session: { id: "session-1", userId: "guest-1", expiresAt: EXPIRES_AT },
      user: {
        id: "guest-1",
        name: "Anonymous",
        email: "temp-q8f2kx@guest.invalid",
        emailVerified: false,
        isAnonymous: true,
        displayName: "Grace",
        timeZone: "Pacific/Auckland",
      },
    };

    expect(playerFromSession(session)).toEqual({
      id: "guest-1",
      isGuest: true,
      email: "",
      displayName: "Grace",
      timeZone: "Pacific/Auckland",
    });
  });

  it("gives a registered player their email for a registered session", () => {
    const session = {
      session: { id: "session-2", userId: "player-1", expiresAt: EXPIRES_AT },
      user: {
        id: "player-1",
        name: "ada@example.test",
        email: "ada@example.test",
        emailVerified: true,
        isAnonymous: false,
        displayName: "Ada",
        timeZone: "Europe/London",
      },
    };

    expect(playerFromSession(session)).toEqual({
      id: "player-1",
      isGuest: false,
      email: "ada@example.test",
      displayName: "Ada",
      timeZone: "Europe/London",
    });
  });

  it("gives nobody without a session", () => {
    expect(playerFromSession(null)).toBeNull();
  });

  it("gives a new guest, who has set nothing yet, an empty display name and time zone", () => {
    const session = {
      session: { id: "session-3", userId: "guest-2", expiresAt: EXPIRES_AT },
      user: {
        id: "guest-2",
        name: "Anonymous",
        email: "temp-z7m4wd@guest.invalid",
        emailVerified: false,
        isAnonymous: true,
        displayName: null,
        timeZone: null,
      },
    };

    expect(playerFromSession(session)).toEqual({
      id: "guest-2",
      isGuest: true,
      email: "",
      displayName: "",
      timeZone: "",
    });
  });

  it("reads a session cached before the player fields existed as a registered player with no display name or time zone", () => {
    const session = {
      session: { id: "session-4", userId: "player-2", expiresAt: EXPIRES_AT },
      user: {
        id: "player-2",
        name: "lin@example.test",
        email: "lin@example.test",
        emailVerified: true,
      },
    };

    expect(playerFromSession(session)).toEqual({
      id: "player-2",
      isGuest: false,
      email: "lin@example.test",
      displayName: "",
      timeZone: "",
    });
  });
});

describe("isRegistered", () => {
  const guest = {
    id: "guest-1",
    isGuest: true,
    email: "",
    displayName: "",
    timeZone: "",
  };

  const registeredPlayer = {
    id: "player-1",
    isGuest: false,
    email: "ada@example.test",
    displayName: "Ada",
    timeZone: "Europe/London",
  };

  it("is true for a registered player", () => {
    expect(isRegistered(registeredPlayer)).toBe(true);
  });

  it.each([
    ["a guest", guest],
    ["nobody", null],
  ])("is false for %s", (_, player) => {
    expect(isRegistered(player)).toBe(false);
  });
});
