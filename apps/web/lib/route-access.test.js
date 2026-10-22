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
    ["/", "landing"],
    ["/home", "public"],
    ["/api/webhooks/resend", "public"],
    ["/account", "protected"],
    ["/account/abc123", "protected"],
    ["/settings/abc123/profile", "protected"],
    ["/api/anything-else", "protected"],
  ])("classifies %s as %s", (pathname, expected) => {
    expect(classifyRoute(pathname)).toBe(expected);
  });
});

describe("loginRedirect", () => {
  it("round-trips the requested path through the callbackUrl query", () => {
    const url = new URL(loginRedirect("/account/abc123"), "http://localhost");

    expect(url.pathname).toBe("/login");
    expect(url.searchParams.get("callbackUrl")).toBe("/account/abc123");
  });

  it("keeps the requested query string inside the callback", () => {
    const url = new URL(
      loginRedirect("/settings/abc123/profile", "?tab=security&x=1"),
      "http://localhost",
    );

    expect(url.searchParams.get("callbackUrl")).toBe(
      "/settings/abc123/profile?tab=security&x=1",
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
    expect(
      resolveRouteAccess({ pathname: "/home", isAuthenticated: false }),
    ).toEqual({ kind: "pass" });
    expect(
      resolveRouteAccess({
        pathname: "/api/webhooks/resend",
        isAuthenticated: true,
      }),
    ).toEqual({ kind: "pass" });
  });

  it("shows the landing page to a signed-out visitor", () => {
    expect(
      resolveRouteAccess({ pathname: "/", isAuthenticated: false }),
    ).toEqual({ kind: "pass" });
  });

  it("sends a signed-in operator on the landing page to their account", () => {
    expect(
      resolveRouteAccess({ pathname: "/", isAuthenticated: true }),
    ).toEqual({ kind: "redirect", location: "/account" });
  });

  it("lets a signed-out visitor reach the auth pages", () => {
    expect(
      resolveRouteAccess({ pathname: "/login", isAuthenticated: false }),
    ).toEqual({ kind: "pass" });
  });

  it("sends a signed-in operator on an auth page to their account", () => {
    expect(
      resolveRouteAccess({ pathname: "/login", isAuthenticated: true }),
    ).toEqual({ kind: "redirect", location: "/account" });
  });

  it("lets a signed-in operator reach a protected page", () => {
    expect(
      resolveRouteAccess({
        pathname: "/account/abc123",
        isAuthenticated: true,
      }),
    ).toEqual({ kind: "pass" });
  });

  it("answers a signed-out request to a protected API route as unauthenticated", () => {
    expect(
      resolveRouteAccess({ pathname: "/api/anything", isAuthenticated: false }),
    ).toEqual({ kind: "unauthenticated" });
  });

  it("sends a signed-out visitor on a protected page to login with a callback", () => {
    expect(
      resolveRouteAccess({
        pathname: "/account/abc123",
        search: "?welcome=1",
        isAuthenticated: false,
      }),
    ).toEqual({
      kind: "redirect",
      location: loginRedirect("/account/abc123", "?welcome=1"),
    });
  });
});
