// Whether Intl takes a raw UTC offset such as `+05:30` as a time zone depends
// on its version, so the shape is checked before Intl is asked: an IANA name
// starts with a letter, and an offset never does.
const IANA_NAME = /^[A-Za-z][\w+-]*(?:\/[\w+-]+)*$/;

// Twice the longest IANA name, America/Argentina/ComodRivadavia.
const MAX_LENGTH = 64;

/**
 * Whether `value` is an IANA time zone name the server's Intl knows, such as
 * `Pacific/Auckland` or `UTC`.
 *
 * @param {unknown} value
 * @returns {boolean}
 */
export function isTimeZone(value) {
  if (
    typeof value !== "string" ||
    value.length > MAX_LENGTH ||
    !IANA_NAME.test(value)
  )
    return false;

  try {
    new Intl.DateTimeFormat("en-US", { timeZone: value });
    return true;
  } catch {
    return false;
  }
}
