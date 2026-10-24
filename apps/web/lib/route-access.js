import {
  apiAuthPrefix,
  authRoutes,
  DEFAULT_LOGIN_REDIRECT,
  publicPrefixes,
  publicRoutes,
} from "@/constants/routes";
import { isRegistered } from "@/features/players/lib/player-from-session";

/**
 * @typedef {import("@/features/players/lib/player-from-session").Player} Player
 * @typedef {"api-auth" | "auth" | "public" | "protected"} RouteClass
 * @typedef {{ kind: "pass" } | { kind: "redirect", location: string } | { kind: "unauthenticated" }} RouteAccess
 */

/**
 * Which access rule a path falls under. Anything not the auth API, an auth
 * page, a public route or under a public prefix is protected.
 *
 * @param {string} pathname
 * @returns {RouteClass}
 */
export function classifyRoute(pathname) {
  if (pathname.startsWith(apiAuthPrefix)) return "api-auth";
  if (authRoutes.includes(pathname)) return "auth";
  if (publicRoutes.includes(pathname)) return "public";
  if (publicPrefixes.some((prefix) => covers(prefix, pathname)))
    return "public";
  return "protected";
}

/**
 * @param {string} prefix
 * @param {string} pathname
 * @returns {boolean}
 */
function covers(prefix, pathname) {
  return pathname === prefix || pathname.startsWith(`${prefix}/`);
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
 * What the proxy does with one request, given only its path and who is
 * asking: a player, or nobody.
 *
 * @param {{ pathname: string, search?: string, player: Player | null }} request
 * @returns {RouteAccess}
 */
export function resolveRouteAccess({ pathname, search = "", player }) {
  switch (classifyRoute(pathname)) {
    case "api-auth":
    case "public":
      return { kind: "pass" };
    case "auth":
      return isRegistered(player)
        ? { kind: "redirect", location: DEFAULT_LOGIN_REDIRECT }
        : { kind: "pass" };
    default:
      if (player) return { kind: "pass" };
      if (covers("/api", pathname)) return { kind: "unauthenticated" };
      return { kind: "redirect", location: loginRedirect(pathname, search) };
  }
}

/**
 * Whether the proxy makes a guest for this request: a page GET from nobody.
 * Prefetches never get one, so a burst of them can't make several guests.
 *
 * @param {{ method: string, pathname: string, headers: Headers, player: Player | null }} request
 * @returns {boolean}
 */
export function shouldCreateGuest({ method, pathname, headers, player }) {
  return (
    !player &&
    method === "GET" &&
    !covers("/api", pathname) &&
    // A two-factor sign-in reaches /2fa without a session, and Better Auth's
    // two-factor endpoints would act for a guest made here instead of the
    // pending sign-in.
    pathname !== "/2fa" &&
    !isPrefetch(headers)
  );
}

/**
 * @param {Headers} headers
 * @returns {boolean}
 */
function isPrefetch(headers) {
  return (
    headers.has("next-router-prefetch") ||
    (headers.get("sec-purpose") ?? "").includes("prefetch") ||
    headers.get("purpose") === "prefetch"
  );
}
