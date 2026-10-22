import { headers } from "next/headers";

import { auth } from "@workspace/auth";

import { Homepage } from "@/app/(home)/_components/homepage";

export default async function LandingPage() {
  const session = await auth.api.getSession({ headers: await headers() });

  return <Homepage isSignedIn={Boolean(session)} />;
}
