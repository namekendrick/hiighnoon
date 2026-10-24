import { describe, expect, it } from "vitest";

import {
  classifyRoute,
  loginRedirect,
  resolveRouteAccess,
  shouldCreateGuest,
} from "./route-access";

const nobody = null;

const guest = {
  id: "guest-1",
  isGuest: true,
  email: "",
  displayName: "",
  timeZone: "",
};

const registeredPlayer = {
  id: "player-1",
  isGuest: false,
  email: "ada@example.test",
  displayName: "Ada",
  timeZone: "Europe/London",
};

const everyone = [
  ["nobody", nobody],
  ["a guest", guest],
  ["a registered player", registeredPlayer],
];

describe("classifyRoute", () => {
  it.each([
    ["/api/auth/sign-in/email", "api-auth"],
    ["/login", "auth"],
    ["/signup", "auth"],
    ["/2fa", "auth"],
    ["/verify-email", "auth"],
    ["/", "public"],
    ["/api/webhooks/resend", "public"],
    ["/join", "public"],
    ["/join/abc", "public"],
    ["/joined", "protected"],
    ["/settings", "protected"],
    ["/settings/profile", "protected"],
    ["/settings/appearance", "protected"],
    ["/api/anything-else", "protected"],
  ])("classifies %s as %s", (pathname, expected) => {
    expect(classifyRoute(pathname)).toBe(expected);
  });
});

describe("loginRedirect", () => {
  it("round-trips the requested path through the callbackUrl query", () => {
    const url = new URL(loginRedirect("/settings/profile"), "http://localhost");

    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("callbackUrl")).toBe("/settings/profile");
  });

  it("keeps the requested query string inside the callback", () => {
    const url = new URL(
      loginRedirect("/settings/profile", "?tab=security&x=1"),
      "http://localhost",
    );

    expect(url.searchParams.get("callbackUrl")).toBe(
      "/settings/profile?tab=security&x=1",
    );
  });
});

describe("resolveRouteAccess", () => {
  it.each(everyone)("passes the auth API through for %s", (_, player) => {
    expect(
      resolveRouteAccess({ pathname: "/api/auth/get-session", player }),
    ).toEqual({ kind: "pass" });
  });

  it.each(everyone)("passes public routes through for %s", (_, player) => {
    expect(
      resolveRouteAccess({ pathname: "/api/webhooks/resend", player }),
    ).toEqual({ kind: "pass" });
  });

  it.each(everyone)("shows the landing page to %s", (_, player) => {
    expect(resolveRouteAccess({ pathname: "/", player })).toEqual({
      kind: "pass",
    });
  });

  it.each(everyone)(
    "opens /join and the paths under it for %s",
    (_, player) => {
      expect(resolveRouteAccess({ pathname: "/join", player })).toEqual({
        kind: "pass",
      });
      expect(resolveRouteAccess({ pathname: "/join/abc", player })).toEqual({
        kind: "pass",
      });
    },
  );

  it("sends nobody on /joined to login, since /join covers whole segments only", () => {
    expect(resolveRouteAccess({ pathname: "/joined", player: nobody })).toEqual(
      { kind: "redirect", location: "/login?callbackUrl=%2Fjoined" },
    );
  });

  it.each([
    ["nobody", nobody],
    ["a guest", guest],
  ])("lets %s reach the auth pages", (_, player) => {
    expect(resolveRouteAccess({ pathname: "/login", player })).toEqual({
      kind: "pass",
    });
    expect(resolveRouteAccess({ pathname: "/signup", player })).toEqual({
      kind: "pass",
    });
  });

  it.each(["/login", "/signup"])(
    "sends a registered player on %s to the landing page",
    (pathname) => {
      expect(
        resolveRouteAccess({ pathname, player: registeredPlayer }),
      ).toEqual({ kind: "redirect", location: "/" });
    },
  );

  it.each([
    ["a guest", guest],
    ["a registered player", registeredPlayer],
  ])("lets %s reach a settings page", (_, player) => {
    expect(
      resolveRouteAccess({
        pathname: "/settings/profile",
        search: "?tab=security",
        player,
      }),
    ).toEqual({ kind: "pass" });
  });

  it.each(["/api", "/api/anything"])(
    "answers nobody on the protected API path %s as unauthenticated",
    (pathname) => {
      expect(resolveRouteAccess({ pathname, player: nobody })).toEqual({
        kind: "unauthenticated",
      });
    },
  );

  it("sends nobody on a settings page to login with the path and query in callbackUrl", () => {
    expect(
      resolveRouteAccess({
        pathname: "/settings/profile",
        search: "?tab=security",
        player: nobody,
      }),
    ).toEqual({
      kind: "redirect",
      location: "/login?callbackUrl=%2Fsettings%2Fprofile%3Ftab%3Dsecurity",
    });
  });
});

describe("shouldCreateGuest", () => {
  const pageGet = (pathname, headers = {}) => ({
    method: "GET",
    pathname,
    headers: new Headers(headers),
  });

  it.each(["/", "/login", "/settings/profile", "/join/abc"])(
    "makes a guest for nobody on a page GET to %s",
    (pathname) => {
      expect(shouldCreateGuest({ ...pageGet(pathname), player: nobody })).toBe(
        true,
      );
    },
  );

  it.each([
    ["a guest", guest],
    ["a registered player", registeredPlayer],
  ])("makes no guest for %s, who already has a session", (_, player) => {
    expect(shouldCreateGuest({ ...pageGet("/"), player })).toBe(false);
  });

  it.each([
    "/api",
    "/api/auth/get-session",
    "/api/webhooks/resend",
    "/api/anything",
  ])("makes no guest for nobody on the API path %s", (pathname) => {
    expect(shouldCreateGuest({ ...pageGet(pathname), player: nobody })).toBe(
      false,
    );
  });

  it("makes no guest for nobody on /2fa, where a two-factor sign-in arrives without a session", () => {
    expect(shouldCreateGuest({ ...pageGet("/2fa"), player: nobody })).toBe(
      false,
    );
  });

  it.each([
    ["router prefetch", { "next-router-prefetch": "1", rsc: "1" }],
    ["browser prefetch", { "sec-purpose": "prefetch" }],
    ["browser prerender", { "sec-purpose": "prefetch;prerender" }],
    ["legacy browser prefetch", { purpose: "prefetch" }],
  ])("makes no guest for nobody's %s", (_, headers) => {
    expect(
      shouldCreateGuest({
        ...pageGet("/settings/profile", headers),
        player: nobody,
      }),
    ).toBe(false);
  });

  it("makes no guest for nobody's POST, such as a server action", () => {
    expect(
      shouldCreateGuest({
        method: "POST",
        pathname: "/",
        headers: new Headers({ "next-action": "7f3a9c" }),
        player: nobody,
      }),
    ).toBe(false);
  });
});
