"use server";

import { isTimeZone } from "@/features/players/lib/time-zone";
import { guardAction } from "@/features/players/server/current-player";
import { updatePlayer } from "@/features/players/server/update-player";

/**
 * Stores the time zone the acting player's browser reports when it differs
 * from theirs, and reissues the session's cookie cache so the next request
 * reads it. `data.changed` says whether pages rendered before need rendering
 * again with the new local date.
 *
 * @param {unknown} timeZone The browser's IANA time zone name.
 */
export async function reportTimeZone(timeZone) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  if (!isTimeZone(timeZone))
    return { status: 400, message: "That isn't a time zone" };

  // Compared with the cookie cache, so an unchanged report costs no database
  // read. The cache misses a zone another device stored since, so this
  // device's report wins only once its cache lapses.
  if (timeZone === player.timeZone)
    return {
      status: 200,
      message: "Time zone unchanged",
      data: { changed: false },
    };

  const failure = await updatePlayer(player, { timeZone });
  if (failure) return failure;

  return { status: 200, message: "Time zone saved", data: { changed: true } };
}
