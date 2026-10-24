"use server";

import { displayNameSchema } from "@/features/players/schemas/display-name";
import { guardAction } from "@/features/players/server/current-player";
import { updatePlayer } from "@/features/players/server/update-player";
import { invalidFields } from "@/lib/action-response";

/**
 * Saves the acting player's display name and reissues the session's cookie
 * cache, so the next page shows it.
 *
 * @param {unknown} values `{ displayName }` from the display name form.
 */
export async function saveDisplayName(values) {
  const { player, refusal } = await guardAction();
  if (refusal) return refusal;

  const validatedFields = displayNameSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { displayName } = validatedFields.data;
  const failure = await updatePlayer(player, { displayName });
  if (failure) return failure;

  return { status: 200, message: "Display name saved", data: { displayName } };
}
