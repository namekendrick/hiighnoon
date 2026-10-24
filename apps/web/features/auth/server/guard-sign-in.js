import "server-only";

import { findRegisteredPlayerByEmail } from "@workspace/database/queries/players";

import { signInWay } from "@/features/auth/lib/sign-in-way";
import { refreshCurrentPlayer } from "@/features/players/server/current-player";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 * @typedef {import("@/features/auth/lib/sign-in-way").SignInWay} SignInWay
 */

/**
 * The first call of a sign-in action after its rate limits: who is asking,
 * read past the session's cookie cache, the registered player with `email`,
 * and which way the sign-in goes, or the refusal the action returns as-is.
 *
 * @param {string} email
 * @returns {Promise<
 *   | { refusal: null, way: Exclude<SignInWay, "refuse">, player: Player | null, registeredPlayer: { id: string } | null }
 *   | { refusal: { status: 409 | 500, message: string } }
 * >}
 */
export async function guardSignIn(email) {
  let player, registeredPlayer;
  try {
    [player, registeredPlayer] = await Promise.all([
      refreshCurrentPlayer(),
      findRegisteredPlayerByEmail(email),
    ]);
  } catch (error) {
    console.error("Reading who is signing in failed", {
      error_message: error?.message,
    });
    return { refusal: { status: 500, message: "Something went wrong." } };
  }

  const way = signInWay({
    player,
    emailIsRegistered: Boolean(registeredPlayer),
  });
  if (way === "refuse")
    return { refusal: { status: 409, message: "You're already signed in." } };

  return { refusal: null, way, player, registeredPlayer };
}
