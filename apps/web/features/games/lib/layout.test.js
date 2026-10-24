import { describe, expect, it } from "vitest";

import { layoutFor } from "./layout";

/**
 * @param {string} slug
 * @param {{ featured: boolean }} flags
 */
const fixtureGame = (slug, { featured }) => ({
  slug,
  name: slug,
  kind: "Daily something",
  tagline: "One short sentence about the game.",
  featured,
  live: false,
  path: `/${slug}`,
});

const GAMES = [
  fixtureGame("riiddle", { featured: false }),
  fixtureGame("triivia", { featured: true }),
  fixtureGame("jiigsaw", { featured: false }),
  fixtureGame("wiinks", { featured: true }),
  fixtureGame("biingo", { featured: false }),
  fixtureGame("liimerick", { featured: false }),
  fixtureGame("miime", { featured: true }),
  fixtureGame("spiin", { featured: false }),
];

/** @param {{ slug: string }[]} games */
const slugsOf = (games) => games.map((game) => game.slug);

describe("layoutFor", () => {
  it.each([
    ["one game", "split", 1, ["riiddle"]],
    ["two games", "split", 2, ["riiddle", "triivia"]],
    ["three games", "columns", 3, ["riiddle", "triivia", "jiigsaw"]],
    ["four games", "columns", 4, ["riiddle", "triivia", "jiigsaw", "wiinks"]],
  ])(
    "lays out %s as %s, all in the row in registry order and none in the grid, whatever the featured flags",
    (_, layout, count, row) => {
      const arranged = layoutFor(GAMES.slice(0, count));

      expect({
        layout: arranged.layout,
        row: slugsOf(arranged.row),
        grid: slugsOf(arranged.grid),
      }).toEqual({ layout, row, grid: [] });
    },
  );

  it.each([
    ["five games", 5, ["triivia", "wiinks"], ["riiddle", "jiigsaw", "biingo"]],
    [
      "eight games",
      8,
      ["triivia", "wiinks", "miime"],
      ["riiddle", "jiigsaw", "biingo", "liimerick", "spiin"],
    ],
  ])(
    "lays out %s as featured: the featured games lead in the row and the rest fill the grid, each in registry order",
    (_, count, row, grid) => {
      const arranged = layoutFor(GAMES.slice(0, count));

      expect({
        layout: arranged.layout,
        row: slugsOf(arranged.row),
        grid: slugsOf(arranged.grid),
      }).toEqual({ layout: "featured", row, grid });
    },
  );

  it.each([
    ["five games", 5, ["jiigsaw", "wiinks", "biingo"]],
    [
      "eight games",
      8,
      ["jiigsaw", "wiinks", "biingo", "liimerick", "miime", "spiin"],
    ],
  ])(
    "with %s and none featured, puts the first two in the row and the rest in the grid",
    (_, count, grid) => {
      const unfeatured = GAMES.slice(0, count).map((game) => ({
        ...game,
        featured: false,
      }));
      const arranged = layoutFor(unfeatured);

      expect({
        layout: arranged.layout,
        row: slugsOf(arranged.row),
        grid: slugsOf(arranged.grid),
      }).toEqual({ layout: "featured", row: ["riiddle", "triivia"], grid });
    },
  );

  it.each([
    ["one game", 1.7, 1],
    ["two games", 1.7, 2],
    ["three games", 2.4, 3],
    ["four games", 2.4, 4],
    ["five games, two of them featured", 1.7, 5],
    ["eight games, three of them featured", 2.4, 8],
  ])(
    "with %s, the active card takes %s shares of the row",
    (_, growth, count) => {
      expect(layoutFor(GAMES.slice(0, count)).growth).toBe(growth);
    },
  );
});
