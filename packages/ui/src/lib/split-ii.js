/**
 * Splits a name around its first "ii", the pair a brand draws with its own
 * dots.
 *
 * @param {string} name
 * @returns {{ before: string, after: string } | null} The text on either side
 *   of the pair, or null when the name has no "ii".
 */
export function splitIi(name) {
  const at = name.indexOf("ii");
  if (at === -1) return null;

  return { before: name.slice(0, at), after: name.slice(at + 2) };
}
