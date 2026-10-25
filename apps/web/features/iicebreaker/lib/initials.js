import { charactersOf } from "@/features/iicebreaker/lib/characters";

/**
 * A player's initials, in capitals: the first character of each of the first
 * two words of their display name, or the first two characters of a one-word
 * name. A character is what a reader sees as one, so an emoji stays whole.
 *
 * @param {string} displayName
 * @returns {string}
 */
export function initialsOf(displayName) {
  const [first, second] = displayName.trim().split(/\s+/u).map(charactersOf);
  const initials = second ? [first[0], second[0]] : first.slice(0, 2);
  return initials.join("").toUpperCase();
}
