import {
  apiAuthPrefix,
  authRoutes,
  DEFAULT_LOGIN_REDIRECT,
  publicRoutes,
} from "@/constants/routes";

/**
 * @typedef {"api-auth" | "auth" | "public" | "protected"} RouteClass
 * @typedef {{ kind: "pass" } | { kind: "redirect", location: string } | { kind: "unauthenticated" }} RouteAccess
 */

/**
 * Which access rule a path falls under. Anything not an auth page, explicitly
 * public, or the auth API is protected.
 *
 * @param {string} pathname
 * @returns {RouteClass}
 */
export function classifyRoute(pathname) {
  if (pathname.startsWith(apiAuthPrefix)) return "api-auth";
  if (authRoutes.includes(pathname)) return "auth";
  if (publicRoutes.includes(pathname)) return "public";
  return "protected";
}

/**
 * The login URL that returns someone to `pathname` (plus its query string)
 * once they have signed in.
 *
 * @param {string} pathname
 * @param {string} [search] The query string, including its leading `?`.
 */
export function loginRedirect(pathname, search = "") {
  return `/login?callbackUrl=${encodeURIComponent(`${pathname}${search}`)}`;
}

/**
 * What the proxy does with one request, given only its path and whether it
 * carries a session.
 *
 * @param {{ pathname: string, search?: string, isAuthenticated: boolean }} request
 * @returns {RouteAccess}
 */
export function resolveRouteAccess({ pathname, search = "", isAuthenticated }) {
  switch (classifyRoute(pathname)) {
    case "api-auth":
    case "public":
      return { kind: "pass" };
    case "auth":
      return isAuthenticated
        ? { kind: "redirect", location: DEFAULT_LOGIN_REDIRECT }
        : { kind: "pass" };
    default:
      if (isAuthenticated) return { kind: "pass" };
      if (pathname.startsWith("/api/")) return { kind: "unauthenticated" };
      return { kind: "redirect", location: loginRedirect(pathname, search) };
  }
}
