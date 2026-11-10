/**
 * The refusal of a guess on any puzzle but the player's puzzle for their
 * local date, as when their midnight has passed since the page loaded.
 *
 * @type {{ status: 409, message: string }}
 */
export const NEW_PUZZLE = { status: 409, message: "There's a new puzzle." };
