import { parseSetCookieHeader } from "better-auth/cookies";
import { NextResponse } from "next/server";

import { auth } from "@workspace/auth";

import { playerFromSession } from "@/features/players/lib/player-from-session";
import { createGuest } from "@/features/players/server/create-guest";
import { resolveRouteAccess, shouldCreateGuest } from "@/lib/route-access";

export async function proxy(request) {
  const { nextUrl } = request;

  const { headers: sessionHeaders, response: session } =
    await auth.api.getSession({
      headers: request.headers,
      returnHeaders: true,
    });
  const setCookies = sessionHeaders.getSetCookie();
  let player = playerFromSession(session);

  if (
    shouldCreateGuest({
      method: request.method,
      pathname: nextUrl.pathname,
      headers: request.headers,
      player,
    })
  ) {
    const guest = await createGuest();
    if (guest) {
      player = guest.player;
      setCookies.push(...guest.setCookies);
    }
  }

  const access = resolveRouteAccess({
    method: request.method,
    pathname: nextUrl.pathname,
    search: nextUrl.search,
    player,
  });

  if (access.kind === "redirect")
    return NextResponse.redirect(new URL(access.location, nextUrl));

  if (access.kind === "unauthenticated")
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  // Better Auth's nextCookies() plugin already puts these cookies on the
  // response for the browser. The page renders from the request, so it needs
  // them as well.
  return NextResponse.next({
    request: { headers: withCookiesApplied(request.headers, setCookies) },
  });
}

/**
 * A copy of the request's headers whose `cookie` header is what the browser
 * will send once it applies `setCookies`: each cookie set replaces the one of
 * the same name, and each one expired is dropped.
 *
 * @param {Headers} requestHeaders
 * @param {string[]} setCookies Set-Cookie values, in the order they were set.
 * @returns {Headers}
 */
function withCookiesApplied(requestHeaders, setCookies) {
  const changed = parseSetCookieHeader(setCookies.join(", "));
  const cookies = (requestHeaders.get("cookie") ?? "")
    .split(";")
    .map((pair) => pair.trim())
    .filter((pair) => pair && !changed.has(pair.split("=")[0]));
  for (const [name, { value, "max-age": maxAge }] of changed)
    if (maxAge !== 0) cookies.push(`${name}=${value}`);

  const headers = new Headers(requestHeaders);
  if (cookies.length > 0) headers.set("cookie", cookies.join("; "));
  else headers.delete("cookie");
  return headers;
}

// Router prefetches must never make a guest, and Next strips their header
// before the proxy runs, so only the matcher can keep them out. Next reads
// `config` statically, so each page entry repeats the condition inline. The
// API entry carries none, so the header can't skip the proxy's 401.
export const config = {
  matcher: [
    {
      source: "/((?!.+\\.[\\w]+$|_next).*)",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
    {
      source: "/",
      missing: [{ type: "header", key: "next-router-prefetch" }],
    },
    "/api(.*)",
  ],
};
