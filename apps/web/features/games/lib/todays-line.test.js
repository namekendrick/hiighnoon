import { describe, expect, it } from "vitest";

import { gamesToday, untilNextDate } from "./todays-line";

/**
 * @param {string} slug
 * @param {{ live: boolean }} flags
 */
const fixtureGame = (slug, { live }) => ({
  slug,
  name: slug,
  kind: "Daily something",
  tagline: "One short sentence about the game.",
  featured: false,
  live,
  path: `/${slug}`,
});

describe("gamesToday", () => {
  it("says nothing while no game is live", () => {
    const games = [
      fixtureGame("riiddle", { live: false }),
      fixtureGame("triivia", { live: false }),
    ];

    expect(gamesToday(games)).toBeNull();
  });

  it("counts one live game in the singular", () => {
    const games = [
      fixtureGame("riiddle", { live: false }),
      fixtureGame("triivia", { live: true }),
    ];

    expect(gamesToday(games)).toBe("1 game today");
  });

  it("counts several live games, leaving out the ones that aren't live", () => {
    const games = [
      fixtureGame("riiddle", { live: true }),
      fixtureGame("triivia", { live: false }),
      fixtureGame("jiigsaw", { live: true }),
      fixtureGame("wiinks", { live: true }),
    ];

    expect(gamesToday(games)).toBe("3 games today");
  });
});

describe("untilNextDate", () => {
  it.each([
    ["4 minutes past noon", new Date(2026, 6, 15, 12, 4), "11h 56m"],
    ["a minute before midnight", new Date(2026, 6, 15, 23, 59), "0h 1m"],
    ["midnight, as the date turns", new Date(2026, 6, 16), "24h 0m"],
  ])("counts down to the next local date from %s", (_, now, countdown) => {
    expect(untilNextDate(now)).toBe(countdown);
  });

  it("rounds a part-minute up, so 12:04:30 pm leaves 11h 56m, as 12:04 pm does", () => {
    expect(untilNextDate(new Date(2026, 6, 15, 12, 4, 30))).toBe("11h 56m");
  });
});
