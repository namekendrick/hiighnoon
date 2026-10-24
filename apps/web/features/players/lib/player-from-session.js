/**
 * @typedef {object} Player
 * @property {string} id
 * @property {boolean} isGuest
 * @property {string} email Empty for a guest.
 * @property {string} displayName Empty until the player picks one.
 * @property {string} timeZone An IANA name, empty until the browser reports one.
 */

/**
 * @typedef {object} SessionUser
 * @property {string} id
 * @property {string} email
 * @property {boolean | null} [isAnonymous]
 * @property {string | null} [displayName]
 * @property {string | null} [timeZone]
 */

/**
 * The player a Better Auth session belongs to, or `null` for nobody. A guest's
 * email is a placeholder, so it comes back empty. A player field the session
 * doesn't carry reads as empty, because cookie caches issued before the field
 * existed don't have it.
 *
 * @param {{ user: SessionUser } | null} session
 * @returns {Player | null}
 */
export function playerFromSession(session) {
  if (!session) return null;

  const { user } = session;
  const isGuest = Boolean(user.isAnonymous);
  return {
    id: user.id,
    isGuest,
    email: isGuest ? "" : user.email,
    displayName: user.displayName ?? "",
    timeZone: user.timeZone ?? "",
  };
}

/**
 * @param {Player | null} player
 * @returns {boolean}
 */
export function isRegistered(player) {
  return Boolean(player) && !player.isGuest;
}
