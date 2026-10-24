export const LANDING = "/";
export const DEFAULT_LOGIN_REDIRECT = LANDING;

export const publicRoutes = [LANDING, "/api/webhooks/resend"];
// Each prefix, written without a trailing slash, makes its own path and every
// path beneath it public.
export const publicPrefixes = ["/join"];
export const authRoutes = ["/login", "/signup", "/2fa", "/verify-email"];
export const apiAuthPrefix = "/api/auth";

export const settingsRoute = (section) => `/settings/${section}`;
