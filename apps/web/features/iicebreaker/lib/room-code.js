// Lowercase letters and digits, without 0, 1, i, l and o, which read as one
// another.
const ALPHABET = "23456789abcdefghjkmnpqrstuvwxyz";
const LENGTH = 6;
const ROOM_CODE = new RegExp(`^[${ALPHABET}]{${LENGTH}}$`);

// The bytes from here up would make the alphabet's first characters likelier
// than the rest, so each is drawn again.
const FIRST_BIASED_BYTE = 256 - (256 % ALPHABET.length);

/**
 * A new room code, drawn from `randomSource`.
 *
 * @param {(array: Uint8Array) => Uint8Array} [randomSource] Fills an array
 *   with random bytes and returns it. The platform's cryptographic source by
 *   default.
 * @returns {string}
 */
export function newRoomCode(
  randomSource = (array) => crypto.getRandomValues(array),
) {
  let code = "";
  while (code.length < LENGTH) {
    for (const byte of randomSource(new Uint8Array(LENGTH - code.length)))
      if (byte < FIRST_BIASED_BYTE) code += ALPHABET[byte % ALPHABET.length];
  }
  return code;
}

/**
 * The room code `value` names, in lowercase, or `null` when it can't be a room
 * code, such as anything that isn't a string.
 *
 * @param {unknown} value A path segment, or what an action was sent.
 * @returns {string | null}
 */
export function readRoomCode(value) {
  if (typeof value !== "string") return null;

  const code = value.toLowerCase();
  return ROOM_CODE.test(code) ? code : null;
}
