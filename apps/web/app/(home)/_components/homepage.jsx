import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Wordmark } from "@workspace/ui/components/wordmark";

import { settingsRoute } from "@/constants/routes";

export const Homepage = ({ isSignedIn }) => {
  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Wordmark className="text-4xl" />
      <Button asChild>
        {isSignedIn ? (
          <Link href={settingsRoute("profile")}>Settings</Link>
        ) : (
          <Link href="/login">Sign in</Link>
        )}
      </Button>
    </main>
  );
};
