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

describe("statusFor", () => {
  it("marks a game that isn't live as coming soon, in navy", () => {
    expect(statusFor(fixtureGame({ live: false }))).toEqual([
      { label: "Coming soon", variant: "inverse" },
    ]);
  });

  it("gives a live game no chips", () => {
    expect(statusFor(fixtureGame({ live: true }))).toEqual([]);
  });
});
