import { CONTENT_TYPES } from "@workspace/content";

/**
 * piicasso's content type, whose own rules check every phrase, painting path
 * and puzzle the generator makes.
 *
 * @type {import("@workspace/content").ContentType}
 */
export const PIICASSO = CONTENT_TYPES.find(({ slug }) => slug === "piicasso");
