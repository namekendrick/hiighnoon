/**
 * Server actions return a uniform `{ status, message, data? }` envelope. These
 * helpers build its refusals and failures, so each action doesn't word or
 * report them its own way.
 */

/**
 * Map a Zod error to the uniform `400` response, surfacing the first issue's
 * message so the client can show a specific, human-readable reason.
 *
 * @param {import("zod").ZodError} error
 * @returns {{ status: 400, message: string }}
 */
export function invalidFields(error) {
  return {
    status: 400,
    message: error?.issues?.[0]?.message ?? "Invalid fields",
  };
}

/**
 * The reply to an action that failed, once the failure is reported.
 *
 * @param {string} description What failed, such as "Joining a room failed".
 * @param {Record<string, string | null>} context The ids of what the action
 *   acted on, such as `{ room_id, player_id }`.
 * @param {unknown} error
 * @returns {{ status: 500, message: string }}
 */
export function failureReply(description, context, error) {
  console.error(description, { ...context, error_message: error?.message });
  return { status: 500, message: "Something went wrong." };
}
