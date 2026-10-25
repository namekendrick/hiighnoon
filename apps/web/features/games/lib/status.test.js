import { describe, expect, it } from "vitest";

import { statusFor } from "./status";

/**
 * @param {{ live: boolean }} flags
 */
const fixtureGame = ({ live }) => ({
  slug: "riiddle",
  name: "riiddle",
  kind: "Brain teaser",
  tagline: "One riddle a day. One hint, if you must.",
  featured: false,
  live,
  path: "/riiddle",
});

const GIVEN_STATUS = {
  chips: [{ label: "New riddle" }],
  href: "/riiddle/today",
};

describe("statusFor", () => {
  it("gives a live game the chips and link its game gives", () => {
    expect(statusFor(fixtureGame({ live: true }), GIVEN_STATUS)).toEqual({
      chips: [{ label: "New riddle" }],
      href: "/riiddle/today",
    });
  });

  it.each([
    ["nothing", undefined],
    ["a card status", GIVEN_STATUS],
  ])(
    "marks a game that isn't live as coming soon, in navy, at its own path, when its game gives %s",
    (_, given) => {
      expect(statusFor(fixtureGame({ live: false }), given)).toEqual({
        chips: [{ label: "Coming soon", variant: "inverse" }],
        href: "/riiddle",
      });
    },
  );

  it("gives a live game without a card status no chips, at its own path", () => {
    expect(statusFor(fixtureGame({ live: true }))).toEqual({
      chips: [],
      href: "/riiddle",
    });
  });
});
