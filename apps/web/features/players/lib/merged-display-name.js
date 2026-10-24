/**
 * @param {{ guestName: string | null, playerName: string | null }} names
 * @returns {string | null}
 */
export function mergedDisplayName({ guestName, playerName }) {
  return playerName || guestName;
}
