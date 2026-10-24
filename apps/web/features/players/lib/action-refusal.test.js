import { describe, expect, it } from "vitest";

import { isDisplayNameRefusal, refusalFor } from "./action-refusal";

const UNNAMED_GUEST = {
  id: "guest-1",
  isGuest: true,
  email: "",
  displayName: "",
  timeZone: "",
};

const UNNAMED_REGISTERED_PLAYER = {
  id: "player-1",
  isGuest: false,
  email: "ada@example.test",
  displayName: "",
  timeZone: "Europe/London",
};

describe("refusalFor", () => {
  it("refuses nobody with a 401 that says to try again later", () => {
    expect(refusalFor(null)).toEqual({
      status: 401,
      message: expect.stringContaining("try again later"),
    });
  });

  it("refuses nobody with a 401 when the action requires a display name", () => {
    expect(refusalFor(null, { requireDisplayName: true })).toMatchObject({
      status: 401,
    });
  });

  it.each([
    ["a guest", UNNAMED_GUEST],
    ["a registered player", UNNAMED_REGISTERED_PLAYER],
  ])(
    "refuses %s without a display name with a 428 when the action requires one",
    (_, player) => {
      expect(refusalFor(player, { requireDisplayName: true })).toEqual({
        status: 428,
        message: expect.any(String),
      });
    },
  );

  it.each([
    ["a guest", UNNAMED_GUEST],
    ["a registered player", UNNAMED_REGISTERED_PLAYER],
  ])(
    "lets %s without a display name act when the action doesn't require one",
    (_, player) => {
      expect(refusalFor(player)).toBeNull();
    },
  );

  it.each([
    ["a guest", { ...UNNAMED_GUEST, displayName: "Grace" }],
    [
      "a registered player",
      { ...UNNAMED_REGISTERED_PLAYER, displayName: "Ada" },
    ],
  ])(
    "lets %s with a display name act when the action requires one",
    (_, player) => {
      expect(refusalFor(player, { requireDisplayName: true })).toBeNull();
    },
  );
});

describe("isDisplayNameRefusal", () => {
  it("recognizes the refusal for a player without a display name", () => {
    const refusal = refusalFor(UNNAMED_GUEST, { requireDisplayName: true });

    expect(isDisplayNameRefusal(refusal)).toBe(true);
  });

  it.each([
    ["the refusal for nobody", refusalFor(null, { requireDisplayName: true })],
    ["a refused input", { status: 400, message: "Enter a display name" }],
    ["a success", { status: 200, message: "Answer saved", data: null }],
    ["an action that returns nothing", undefined],
  ])("doesn't take %s for a missing display name", (_, response) => {
    expect(isDisplayNameRefusal(response)).toBe(false);
  });
});
