import { isRegistered } from "@/features/players/lib/player-from-session";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 * @typedef {"add-email" | "merge" | "sign-in" | "refuse"} SignInWay
 */

/**
 * Which way a sign-in with a code goes, given who is asking and whether a
 * registered player has the email. A guest adds an email no registered player
 * has to their own row, so they stay the same player, and a guest with a
 * registered player's email is merged into that player.
 *
 * @param {{ player: Player | null, emailIsRegistered: boolean }} request
 * @returns {SignInWay}
 */
export function signInWay({ player, emailIsRegistered }) {
  if (isRegistered(player)) return "refuse";
  if (player?.isGuest) return emailIsRegistered ? "merge" : "add-email";
  return "sign-in";
}
