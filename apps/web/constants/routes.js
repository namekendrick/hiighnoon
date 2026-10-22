/** The landing page: guests see the homepage, signed-in operators go to their account. */
export const LANDING = "/";
/** The homepage at a stable URL that never redirects. */
export const HOME = "/home";

export const publicRoutes = [HOME, "/api/webhooks/resend"];
export const authRoutes = ["/login", "/signup", "/2fa", "/verify-email"];
export const apiAuthPrefix = "/api/auth";

/** The entry page: decides which account an operator lands in. */
export const ACCOUNT_ENTRY = "/account";
export const DEFAULT_LOGIN_REDIRECT = ACCOUNT_ENTRY;

export const accountRoute = (accountId) => `${ACCOUNT_ENTRY}/${accountId}`;

export const settingsRoute = (accountId, section) =>
  `/settings/${accountId}/${section}`;
