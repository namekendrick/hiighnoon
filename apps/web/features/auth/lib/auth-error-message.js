/**
 * @typedef {object} AuthErrorCopy
 * @property {Record<string, string>} [codes] Copy for the better-auth error
 *   codes the call can return.
 * @property {string} rateLimited Copy for a 429, which better-auth sends
 *   without a code.
 * @property {string} fallback Copy for every other failure.
 */

/**
 * The copy to show for a failed better-auth client call. better-auth's own
 * messages are written for developers ("Invalid two factor cookie",
 * "[body.email] Invalid email address"), so none of them reach the page.
 *
 * @param {{ status: number, code?: string }} error
 * @param {AuthErrorCopy} copy
 * @returns {string}
 */
export function authErrorMessage(error, { codes = {}, rateLimited, fallback }) {
  if (error.status === 429) return rateLimited;
  return codes[error.code] ?? fallback;
}
