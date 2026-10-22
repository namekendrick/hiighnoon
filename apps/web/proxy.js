import { headers } from "next/headers";
import { NextResponse } from "next/server";

import { auth } from "@workspace/auth";

import { resolveRouteAccess } from "@/lib/route-access";

export async function proxy(request) {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  const { nextUrl } = request;

  const access = resolveRouteAccess({
    pathname: nextUrl.pathname,
    search: nextUrl.search,
    isAuthenticated: Boolean(session),
  });

  if (access.kind === "redirect")
    return NextResponse.redirect(new URL(access.location, nextUrl));

  if (access.kind === "unauthenticated")
    return NextResponse.json({ error: "Unauthenticated" }, { status: 401 });

  return NextResponse.next();
}

export const config = {
  matcher: ["/((?!.+\\.[\\w]+$|_next).*)", "/", "/(api|trpc)(.*)"],
};
