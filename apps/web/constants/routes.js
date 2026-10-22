export const LANDING = "/";
export const DEFAULT_LOGIN_REDIRECT = LANDING;

export const publicRoutes = [LANDING, "/api/webhooks/resend"];
export const authRoutes = ["/login", "/signup", "/2fa", "/verify-email"];
export const apiAuthPrefix = "/api/auth";

export const settingsRoute = (section) => `/settings/${section}`;
