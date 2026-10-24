/**
 * @typedef {import("@/features/games/lib/registry").Game} Game
 * @typedef {"split" | "columns" | "featured"} Layout
 */

/**
 * How the landing page lays out the games, given in registry order. One or two
 * split the row between them and three or four sit in columns, whatever their
 * featured flags. Five or more are featured: the featured games lead in the
 * row, or the first two when none is, and the rest fill the grid, each in
 * registry order. `growth` is the share of the row the active card takes while
 * every other card keeps one: 1.7 in a row of one or two, about 63/37 for two,
 * and 2.4 in a row of three or more.
 *
 * @param {Game[]} games
 * @returns {{ layout: Layout, row: Game[], grid: Game[], growth: number }}
 */
export function layoutFor(games) {
  if (games.length < 5) {
    return {
      layout: games.length <= 2 ? "split" : "columns",
      row: games,
      grid: [],
      growth: growthIn(games),
    };
  }

  const row = games.some((game) => game.featured)
    ? games.filter((game) => game.featured)
    : games.slice(0, 2);

  return {
    layout: "featured",
    row,
    grid: games.filter((game) => !row.includes(game)),
    growth: growthIn(row),
  };
}

/**
 * @param {Game[]} row
 */
function growthIn(row) {
  return row.length <= 2 ? 1.7 : 2.4;
}
