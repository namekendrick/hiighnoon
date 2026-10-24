import { createHmac } from "node:crypto";

/**
 * Stands in for an email address wherever one would be stored. It's keyed
 * with the auth secret, since anyone could match a plain hash against a list
 * of addresses, and labelled, so a hash made for one use can't pass for
 * another's.
 *
 * @param {string} label
 * @param {string} value
 * @returns {string}
 */
export function keyedHash(label, value) {
  const secret = process.env.BETTER_AUTH_SECRET;
  if (!secret) throw new Error("BETTER_AUTH_SECRET is not set");
  return createHmac("sha256", secret).update(`${label}:${value}`).digest("hex");
}
