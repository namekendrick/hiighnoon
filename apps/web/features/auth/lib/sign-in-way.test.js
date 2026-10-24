import { describe, expect, it } from "vitest";

import { signInWay } from "./sign-in-way";

const GUEST = {
  id: "guest-1",
  isGuest: true,
  email: "",
  displayName: "Grace",
  timeZone: "Pacific/Auckland",
};

const REGISTERED_PLAYER = {
  id: "player-1",
  isGuest: false,
  email: "ada@example.test",
  displayName: "Ada",
  timeZone: "Europe/London",
};

describe("signInWay", () => {
  it("keeps the row of a guest whose email no registered player has", () => {
    expect(signInWay({ player: GUEST, emailIsRegistered: false })).toBe(
      "add-email",
    );
  });

  it("merges a guest whose email belongs to a registered player", () => {
    expect(signInWay({ player: GUEST, emailIsRegistered: true })).toBe("merge");
  });

  it.each([
    ["no registered player has", false],
    ["belongs to a registered player", true],
  ])("signs in nobody with an email that %s", (_, emailIsRegistered) => {
    expect(signInWay({ player: null, emailIsRegistered })).toBe("sign-in");
  });

  it.each([
    ["no registered player has", false],
    ["belongs to a registered player", true],
  ])(
    "refuses a registered player with an email that %s",
    (_, emailIsRegistered) => {
      expect(signInWay({ player: REGISTERED_PLAYER, emailIsRegistered })).toBe(
        "refuse",
      );
    },
  );
});
