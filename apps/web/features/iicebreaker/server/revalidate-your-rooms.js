import "server-only";

import { revalidatePath } from "next/cache";

import { iicebreakerRoute, LANDING } from "@/constants/routes";

/**
 * Marks the landing page, for iicebreaker's card, and `/iicebreaker` stale
 * after a write that changes the acting player's rooms. Both render afresh on
 * every request, but going back shows the browser's cached copy of either
 * until an action revalidates it.
 */
export function revalidateYourRooms() {
  revalidatePath(LANDING);
  revalidatePath(iicebreakerRoute);
}
