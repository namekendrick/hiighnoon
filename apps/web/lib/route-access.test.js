import { describe, expect, it } from "vitest";

import {
  classifyRoute,
  loginRedirect,
  resolveRouteAccess,
} from "./route-access";

describe("classifyRoute", () => {
  it.each([
    ["/api/auth/sign-in/email", "api-auth"],
    ["/login", "auth"],
    ["/signup", "auth"],
    ["/2fa", "auth"],
    ["/verify-email", "auth"],
    ["/", "public"],
    ["/api/webhooks/resend", "public"],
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
  it("passes the auth API through with or without a session", () => {
    const pathname = "/api/auth/get-session";

    expect(resolveRouteAccess({ pathname, isAuthenticated: false })).toEqual({
      kind: "pass",
    });
    expect(resolveRouteAccess({ pathname, isAuthenticated: true })).toEqual({
      kind: "pass",
    });
  });

  it("passes public routes through with or without a session", () => {
    const pathname = "/api/webhooks/resend";

    expect(resolveRouteAccess({ pathname, isAuthenticated: false })).toEqual({
      kind: "pass",
    });
    expect(resolveRouteAccess({ pathname, isAuthenticated: true })).toEqual({
      kind: "pass",
    });
  });

  it("shows the landing page to a signed-in player and to someone who isn't signed in", () => {
    const pathname = "/";

    expect(resolveRouteAccess({ pathname, isAuthenticated: true })).toEqual({
      kind: "pass",
    });
    expect(resolveRouteAccess({ pathname, isAuthenticated: false })).toEqual({
      kind: "pass",
    });
  });

  it("lets someone who isn't signed in reach the auth pages", () => {
    expect(
      resolveRouteAccess({ pathname: "/login", isAuthenticated: false }),
    ).toEqual({ kind: "pass" });
  });

  it.each(["/login", "/signup"])(
    "sends a signed-in player on %s to the landing page",
    (pathname) => {
      expect(resolveRouteAccess({ pathname, isAuthenticated: true })).toEqual({
        kind: "redirect",
        location: "/",
      });
    },
  );

  it("lets a signed-in player reach a settings page", () => {
    expect(
      resolveRouteAccess({
        pathname: "/settings/profile",
        search: "?tab=security",
        isAuthenticated: true,
      }),
    ).toEqual({ kind: "pass" });
  });

  it("answers a signed-out request to a protected API route as unauthenticated", () => {
    expect(
      resolveRouteAccess({ pathname: "/api/anything", isAuthenticated: false }),
    ).toEqual({ kind: "unauthenticated" });
  });

  it("sends someone who isn't signed in on a settings page to login with a callback", () => {
    expect(
      resolveRouteAccess({
        pathname: "/settings/profile",
        search: "?tab=security",
        isAuthenticated: false,
      }),
    ).toEqual({
      kind: "redirect",
      location: "/login?callbackUrl=%2Fsettings%2Fprofile%3Ftab%3Dsecurity",
    });
  });
});
