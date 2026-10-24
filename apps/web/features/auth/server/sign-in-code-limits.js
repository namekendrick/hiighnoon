import "server-only";

import { keyedHash } from "@workspace/auth";

import { getClientIp } from "@/features/auth/lib/request-ip";
import { checkRateLimit } from "@/features/auth/server/rate-limit";

const MINUTE_MS = 60 * 1000;

const SIGN_IN_CODES_PER_IP = {
  name: "sign_in_codes_per_ip",
  max: 5,
  windowMs: MINUTE_MS,
};

const SIGN_IN_CODES_PER_ADDRESS = {
  name: "sign_in_codes_per_address",
  max: 3,
  windowMs: 5 * MINUTE_MS,
};

// Above a code's own attempts (`SIGN_IN_CODE_ATTEMPTS`), so a player who uses
// up one code can still enter the next.
const SIGN_IN_CODE_ENTRIES_PER_ADDRESS = {
  name: "sign_in_code_entries_per_address",
  max: 10,
  windowMs: 10 * MINUTE_MS,
};

/**
 * Counts a request for a sign-in code to `email` and says whether both this
 * request's IP and the address are within their limits. A request without an
 * IP is held to the address's limit only.
 *
 * @param {string} email A trimmed, lowercased address.
 * @returns {Promise<boolean>} Whether a code may be sent.
 */
export async function checkCodeSendLimits(email) {
  const ip = await getClientIp();
  // Ahead of the address's limit, so one IP's refused requests don't count
  // against the addresses they name.
  if (ip && !(await withinLimit(SIGN_IN_CODES_PER_IP, ip))) return false;

  return withinLimit(SIGN_IN_CODES_PER_ADDRESS, hashOf(email));
}

/**
 * Counts an entry of a sign-in code for `email` and says whether the address is
 * within its limit.
 *
 * @param {string} email A trimmed, lowercased address.
 * @returns {Promise<boolean>} Whether the code may be checked.
 */
export async function checkCodeEntryLimit(email) {
  return withinLimit(SIGN_IN_CODE_ENTRIES_PER_ADDRESS, hashOf(email));
}

/**
 * @param {{ name: string, max: number, windowMs: number }} limit
 * @param {string} subject An IP, or the hash of an address.
 * @returns {Promise<boolean>}
 */
async function withinLimit(limit, subject) {
  const allowed = await checkRateLimit(`${limit.name}:${subject}`, limit);
  if (!allowed)
    console.warn("Sign-in code rate limit reached", { limit: limit.name });
  return allowed;
}

/**
 * Per-address keys hold this instead of the address.
 *
 * @param {string} email
 * @returns {string}
 */
function hashOf(email) {
  return keyedHash("sign-in-code-rate-limit", email);
}
