import { phraseProblems } from "@workspace/content";

/**
 * @typedef {import("@workspace/content").Entry} Entry
 */

/**
 * A phrase that a run won't make a puzzle of, and why.
 *
 * @typedef {object} Refusal
 * @property {string} phrase
 * @property {string[]} reasons
 */

/**
 * @param {string} phrase
 * @returns {string} Its letters in lowercase, which two phrases share when
 *   they differ only in case, punctuation or spacing.
 */
function lettersOf(phrase) {
  return phrase.toLowerCase().replace(/[^a-z]/g, "");
}

/**
 * @param {string} phrase
 * @param {Map<string, Entry>} scheduled piicasso's entries, by their phrase's
 *   letters.
 * @param {Map<string, string>} given The run's phrases before this one, by
 *   their letters.
 * @returns {string[]}
 */
function reasonsToRefuse(phrase, scheduled, given) {
  const problems = phraseProblems(phrase);
  if (problems.length > 0) return problems;

  const letters = lettersOf(phrase);
  const entry = scheduled.get(letters);
  if (entry) {
    return [
      `It's in piicasso's schedule already, on ${entry.date}, as "${entry.fields.phrase}"`,
    ];
  }
  const earlier = given.get(letters);
  if (earlier !== undefined) {
    return [`It's given twice, the first time as "${earlier}"`];
  }
  return [];
}

/**
 * The phrases a run refuses: any that breaks the content type's rule for a
 * playable phrase, is in piicasso's schedule already, or is given twice,
 * ignoring case and punctuation.
 *
 * @param {string[]} phrases
 * @param {Entry[]} entries piicasso's schedule.
 * @returns {Refusal[]}
 */
export function refusePhrases(phrases, entries) {
  const scheduled = new Map(
    entries.map((entry) => [lettersOf(entry.fields.phrase), entry]),
  );
  /** @type {Map<string, string>} */
  const given = new Map();
  /** @type {Refusal[]} */
  const refusals = [];
  for (const phrase of phrases) {
    const reasons = reasonsToRefuse(phrase, scheduled, given);
    if (reasons.length > 0) refusals.push({ phrase, reasons });
    if (!given.has(lettersOf(phrase))) given.set(lettersOf(phrase), phrase);
  }
  return refusals;
}
