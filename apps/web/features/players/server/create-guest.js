import "server-only";

import { headers } from "next/headers";

import { auth } from "@workspace/auth";

import { getClientIp } from "@/features/auth/lib/request-ip";
import { checkRateLimit } from "@/features/auth/server/rate-limit";
import { playerFromSession } from "@/features/players/lib/player-from-session";

const GUESTS_PER_IP_PER_HOUR = 30;

/**
 * Makes a guest for a request that arrived without a session, unless the
 * request's IP has made too many this hour or creation fails. Better Auth
 * would replace a registered player's session with the guest's, so callers
 * check for a session first.
 *
 * @returns {Promise<{ player: import("@/features/players/lib/player-from-session").Player, setCookies: string[] } | null>}
 *   The guest and the Set-Cookie headers that carry their session, or `null`
 *   when no guest was made.
 */
export async function createGuest() {
  const ip = await getClientIp();

  if (ip) {
    const allowed = await checkRateLimit(`guest:${ip}`, {
      windowMs: 60 * 60 * 1000,
      max: GUESTS_PER_IP_PER_HOUR,
    });
    if (!allowed) {
      console.warn("Guest creation rate-limited", {
        guests_per_ip_per_hour: GUESTS_PER_IP_PER_HOUR,
      });
      return null;
    }
  }

  try {
    const { headers: responseHeaders, response } =
      await auth.api.signInAnonymous({
        headers: await headers(),
        returnHeaders: true,
      });

    // The sign-in's reply leaves out the guest flag it just set.
    const user = { ...response.user, isAnonymous: true };
    return {
      player: playerFromSession({ user }),
      setCookies: responseHeaders.getSetCookie(),
    };
  } catch (error) {
    console.error("Guest creation failed", {
      error_message: error?.message,
      status_code: error?.statusCode,
    });
    return null;
  }
}
