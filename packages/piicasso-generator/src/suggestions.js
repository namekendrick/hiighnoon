import { refusePhrases } from "./phrases.js";

/**
 * @typedef {import("./phrases.js").Refusal} Refusal
 */

const MOST_REQUESTS = 3;

/**
 * Phrases for a run's puzzles, suggested by the language model and each
 * checked like the author's. Refused suggestions are replaced by asking again,
 * up to three requests in all, and every request names the phrases already
 * scheduled or suggested.
 *
 * @param {import("./services/index.js").LanguageModel} languageModel
 * @param {import("@workspace/content").Entry[]} entries piicasso's schedule.
 * @param {number} count
 * @returns {Promise<{ phrases: string[], refusals: Refusal[], error?: unknown }>}
 *   The suggestions kept, in the order suggested, which fall short of `count`
 *   only when the last request still leaves some refused or the language model
 *   fails with `error`; and every suggestion refused.
 */
export async function suggestPhrases(languageModel, entries, count) {
  const scheduled = entries.map(({ fields }) => fields.phrase);
  /** @type {string[]} */
  let suggested = [];
  /** @type {string[]} */
  const phrases = [];
  /** @type {Refusal[]} */
  const refusals = [];
  for (
    let requests = 0;
    requests < MOST_REQUESTS && phrases.length < count;
    requests += 1
  ) {
    let suggestions;
    try {
      suggestions = await languageModel.suggestPhrases({
        count: count - phrases.length,
        scheduled,
        suggested,
      });
    } catch (error) {
      return { phrases, refusals, error };
    }
    suggested = [...suggested, ...suggestions];
    for (const phrase of suggestions) {
      // The phrases kept so far pass, so only this one can be refused.
      const [refusal] = refusePhrases([...phrases, phrase], entries);
      if (refusal) refusals.push(refusal);
      else phrases.push(phrase);
    }
  }
  return { phrases, refusals };
}
