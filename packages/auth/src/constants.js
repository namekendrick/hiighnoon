// Apart from auth.js, which imports the database, so client components can
// import these too.

export const SIGN_IN_CODE_LENGTH = 6;
export const SIGN_IN_CODE_EXPIRY_MINUTES = 10;
export const SIGN_IN_CODE_ATTEMPTS = 5;

// `.invalid` is reserved, so no mail meant for a guest can reach anyone.
export const GUEST_EMAIL_DOMAIN = "guest.invalid";

/**
 * @param {string} email
 * @returns {boolean}
 */
export function isGuestEmail(email) {
  return email.toLowerCase().endsWith(`@${GUEST_EMAIL_DOMAIN}`);
}
