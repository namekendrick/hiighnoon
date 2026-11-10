import { randomIndex, shuffled } from "./random.js";
import { TAKES } from "./takes.js";

/**
 * @typedef {import("./takes.js").Take} Take
 */

/**
 * @typedef {object} ArtistAndStyle
 * @property {string} artist
 * @property {string} style
 */

/**
 * The artists and styles that paintings are made in, each written as
 * piicasso's finish panel shows it. Every one is figurative, so it can show a
 * scene.
 *
 * @type {ArtistAndStyle[]}
 */
export const ARTISTS = [
  { artist: "Claude Monet", style: "Impressionism" },
  { artist: "Vincent van Gogh", style: "Post-Impressionism" },
  { artist: "Pablo Picasso", style: "Cubism" },
  { artist: "Salvador Dalí", style: "Surrealism" },
  { artist: "Andy Warhol", style: "Pop art" },
  { artist: "Caravaggio", style: "Baroque" },
  { artist: "Leonardo da Vinci", style: "Renaissance" },
  { artist: "Caspar David Friedrich", style: "Romanticism" },
  { artist: "Georges Seurat", style: "Pointillism" },
  { artist: "Alphonse Mucha", style: "Art nouveau" },
  { artist: "Katsushika Hokusai", style: "Ukiyo-e" },
  { artist: "Henri Matisse", style: "Fauvism" },
  { artist: "Gustave Courbet", style: "Realism" },
  { artist: "Edvard Munch", style: "Expressionism" },
  { artist: "Henri Rousseau", style: "Naïve art" },
  { artist: "Tamara de Lempicka", style: "Art deco" },
  { artist: "Gustav Klimt", style: "Symbolism" },
  { artist: "Johannes Vermeer", style: "Dutch Golden Age" },
];

/**
 * What one painting is to be.
 *
 * @typedef {ArtistAndStyle & { take: Take }} PaintingPlan
 */

/**
 * @param {ArtistAndStyle} pair
 * @param {ArtistAndStyle} other
 * @returns {boolean}
 */
function isSameArtistAndStyle(pair, other) {
  return pair.artist === other.artist && pair.style === other.style;
}

/**
 * @param {ArtistAndStyle[]} used
 * @returns {ArtistAndStyle[]}
 */
function unusedArtistsAndStyles(used) {
  return ARTISTS.filter(
    (pair) => !used.some((other) => isSameArtistAndStyle(pair, other)),
  );
}

/**
 * A puzzle's paintings, each in an artist and style that no other has and
 * with a take of its own, all picked at random.
 *
 * @param {import("./random.js").RandomSource} random
 * @param {ArtistAndStyle[]} [used] Artists and styles to leave out, such as
 *   those of the puzzle being re-made.
 * @returns {PaintingPlan[]}
 */
export function planPaintings(random, used = []) {
  const artists = shuffled(unusedArtistsAndStyles(used), random);
  const takes = /** @type {Take[]} */ (Object.keys(TAKES));
  return shuffled(takes, random).map((take, index) => ({
    ...artists[index],
    take,
  }));
}

/**
 * A painting to make in place of one of a puzzle's, in an artist and style
 * picked at random from those that none of the puzzle's paintings has, the
 * replaced one's included, with the take given.
 *
 * @param {ArtistAndStyle[]} used The puzzle's paintings.
 * @param {Take} take
 * @param {import("./random.js").RandomSource} random
 * @returns {PaintingPlan}
 */
export function planPaintingInPlace(used, take, random) {
  const unused = unusedArtistsAndStyles(used);
  return { ...unused[randomIndex(unused.length, random)], take };
}
