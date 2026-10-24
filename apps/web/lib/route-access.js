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
 * What the proxy does with one request, given only its method, its path and
 * who is asking: a player, or nobody.
 *
 * @param {{ method?: string, pathname: string, search?: string, player: Player | null }} request
 * @returns {RouteAccess}
 */
export function resolveRouteAccess({
  method = "GET",
  pathname,
  search = "",
  player,
}) {
  switch (classifyRoute(pathname)) {
    case "api-auth":
    case "public":
      return { kind: "pass" };
    case "auth":
      // A registered player's server action passes: it can't follow a
      // redirect to another page, and the action refuses them in its own
      // words.
      return isRegistered(player) && method !== "POST"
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
