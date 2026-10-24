import "server-only";

import { headers } from "next/headers";
import { cache } from "react";

import { auth } from "@workspace/auth";

import { refusalFor } from "@/features/players/lib/action-refusal";
import {
  isRegistered,
  playerFromSession,
} from "@/features/players/lib/player-from-session";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 * @typedef {import("@/features/players/lib/action-refusal").ActionRefusal} ActionRefusal
 */

const readSession = cache(async () =>
  auth.api.getSession({ headers: await headers() }),
);

/**
 * Who is asking: the player behind this request's session, guest or
 * registered, or `null` for nobody. The session is read once per request.
 *
 * @returns {Promise<Player | null>}
 */
export async function getCurrentPlayer() {
  return playerFromSession(await readSession());
}

/**
 * A registered player's avatar image and two-factor state, from the same
 * session read as `getCurrentPlayer`, or `null` for a guest or nobody.
 *
 * @returns {Promise<{ image: string | null, twoFactorEnabled: boolean } | null>}
 */
export async function getRegisteredPlayerDetails() {
  const session = await readSession();
  if (!isRegistered(playerFromSession(session))) return null;

  const { image, twoFactorEnabled } = session.user;
  return { image: image ?? null, twoFactorEnabled: Boolean(twoFactorEnabled) };
}

/**
 * The current player read from the database, past the session's cookie cache,
 * which it reissues so the next request sees a player field just written. Only
 * a server action can reissue it: pages can't set cookies.
 *
 * @returns {Promise<Player | null>}
 */
export async function refreshCurrentPlayer() {
  const session = await auth.api.getSession({
    headers: await headers(),
    query: { disableCookieCache: true },
  });
  return playerFromSession(session);
}

/**
 * The first call of a server action that acts for a player: the acting player,
 * or the refusal the action returns as-is. Before refusing a missing display
 * name it reads past the cookie cache, so a name saved on another device
 * within the cache's lifetime counts.
 *
 * @param {{ requireDisplayName?: boolean }} [requirement]
 * @returns {Promise<{ player: Player, refusal: null } | { player: null, refusal: ActionRefusal }>}
 */
export async function guardAction(requirement = {}) {
  let player = await getCurrentPlayer();
  if (requirement.requireDisplayName && player && !player.displayName)
    player = await refreshCurrentPlayer();

  const refusal = refusalFor(player, requirement);
  return refusal ? { player: null, refusal } : { player, refusal: null };
}
