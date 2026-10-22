/**
 * Server actions return a uniform `{ status, message, data? }` envelope
 * (see `features/changes/server/index.js` as the reference). These helpers keep
 * the validation-error mapping consistent so each action doesn't format Zod
 * issues its own way.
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
