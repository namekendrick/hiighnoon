import { iicebreaker } from "./iicebreaker.js";
import { piicasso } from "./piicasso.js";

/**
 * @typedef {object} ContentType
 * @property {string} slug The game's slug, which is also its schedule folder's name.
 * @property {import("zod").ZodObject} fields The entry's fields, as a strict schema.
 * @property {string} table The game's table that holds its entries, with the fields as columns beside the date.
 * @property {Record<string, string>} [itemNames] What a problem calls one item of each field that holds a list, such as `painting` for `paintings`.
 */

/**
 * A game adds its content type here. Nothing registers itself on import, so
 * no game's schedule can go unchecked because its module wasn't loaded.
 *
 * @type {ContentType[]}
 */
export const CONTENT_TYPES = [iicebreaker, piicasso];
