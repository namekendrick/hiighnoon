import { headers } from "next/headers";
import { redirect } from "next/navigation";

import { auth } from "./auth";

export const requireAuth = async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (!session) redirect("/login");

  return session;
};

/**
 * Sends a registered player to `/`. A guest's session doesn't count, so a
 * guest can still sign in as a registered player in this browser.
 */
export const requireUnauth = async () => {
  const session = await auth.api.getSession({
    headers: await headers(),
  });

  if (session && !session.user.isAnonymous) redirect("/");
};
