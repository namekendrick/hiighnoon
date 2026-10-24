/**
 * @typedef {object} Game
 * @property {string} slug Lowercase letters and digits, unique.
 * @property {string} name The game's lowercase name.
 * @property {string} kind A few words on what sort of game it is.
 * @property {string} tagline
 * @property {boolean} featured Leads the landing page once it has five or more games.
 * @property {boolean} live Until a game is live, its path shows a coming-soon page.
 * @property {string} path `/<slug>`.
 */

/**
 * The hub's games, in the order the landing page draws them. It stays plain
 * data that imports no components, because route access reads it inside the
 * proxy.
 *
 * @type {Game[]}
 */
export const GAMES = [
  {
    slug: "iicebreaker",
    name: "iicebreaker",
    kind: "Daily team warm-up",
    tagline:
      "Everyone answers today's question. Then the reveal: who said what?",
    featured: true,
    live: false,
  },
  {
    slug: "piicasso",
    name: "piicasso",
    kind: "Daily puzzle",
    tagline: "Three paintings hide one phrase. Uncover it letter by letter.",
    featured: true,
    live: false,
  },
  {
    slug: "hiither",
    name: "hiither",
    kind: "Daily geo guess",
    tagline:
      "Watch a short clip from somewhere in the world. Then guess where it was filmed.",
    featured: false,
    live: false,
  },
].map((entry) => ({ ...entry, path: `/${entry.slug}` }));

/**
 * The registered game at `slug` if it isn't live yet, or null.
 *
 * @param {string} slug
 * @param {Game[]} [games]
 * @returns {Game | null}
 */
export function comingSoonGame(slug, games = GAMES) {
  return games.find((game) => game.slug === slug && !game.live) ?? null;
}
