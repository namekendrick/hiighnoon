/**
 * What the generator's core asks of the world. The command builds the real
 * services from this folder's modules, and the tests fake them.
 *
 * @typedef {object} Services
 * @property {LanguageModel} languageModel
 * @property {Painter} painter
 * @property {Storage} storage
 * @property {Schedule} schedule
 */

/**
 * @typedef {object} LanguageModel
 * @property {(request: { count: number, scheduled: string[], suggested: string[] }) => Promise<string[]>} suggestPhrases
 *   `count` phrases for new puzzles, following piicasso's brief, and none of
 *   them one of the schedule's phrases or those suggested earlier in the run.
 * @property {(request: { phrase: string, paintings: import("../artists.js").PaintingPlan[] }) => Promise<string[]>} writeImagePrompts
 *   One image prompt for each painting, in order, written together so that
 *   the paintings show different scenes.
 * @property {(painting: Painting) => Promise<string[]>} findWriting Each piece
 *   of writing a painting holds, such as letters, words, numbers or a
 *   signature, described. None when it holds no writing.
 */

/**
 * A painting as the painter makes it.
 *
 * @typedef {object} Painting
 * @property {Uint8Array} data
 * @property {string} format Its file type, such as `webp`, which is also its
 *   file name's extension.
 */

/**
 * @typedef {object} Painter
 * @property {(imagePrompt: string) => Promise<Painting>} paint
 */

/**
 * @typedef {object} Storage
 * @property {(path: string, painting: Painting) => Promise<{ url: string }>} upload
 *   Uploads a painting to public storage at `path`, never replacing one
 *   already there.
 * @property {(url: string) => Promise<void>} delete
 */

/**
 * @typedef {object} Schedule
 * @property {(entry: import("@workspace/content").Entry) => Promise<{ problems: import("@workspace/content").Problem[] }>} write
 *   Writes piicasso's entry as its date's file, replacing any the date has,
 *   or refuses it with the content check's problems and writes nothing.
 */

export {};
