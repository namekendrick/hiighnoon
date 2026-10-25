import { iicebreaker } from "./iicebreaker.js";

/**
 * @typedef {object} ContentType
 * @property {string} slug The game's slug, which is also its schedule folder's name.
 * @property {import("zod").ZodObject} fields The entry's fields, as a strict schema.
 * @property {string} table The game's table that holds its entries, with the fields as columns beside the date.
 */

/**
 * A game adds its content type here. Nothing registers itself on import, so
 * no game's schedule can go unchecked because its module wasn't loaded.
 *
 * @type {ContentType[]}
 */
export const CONTENT_TYPES = [iicebreaker];
