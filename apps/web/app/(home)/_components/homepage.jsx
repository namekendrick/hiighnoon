import Link from "next/link";

import { Button } from "@workspace/ui/components/button";
import { Wordmark } from "@workspace/ui/components/wordmark";

import { settingsRoute } from "@/constants/routes";
import { isRegistered } from "@/features/players/lib/player-from-session";

export const Homepage = ({ player }) => {
  return (
    <main className="bg-background flex min-h-svh flex-col items-center justify-center gap-8 p-6">
      <Wordmark className="text-4xl" />
      <div className="flex flex-wrap justify-center gap-3">
        {player && (
          <Button asChild>
            <Link href={settingsRoute("profile")}>Settings</Link>
          </Button>
        )}
        {!isRegistered(player) && (
          <Button asChild variant={player ? "outline" : "default"}>
            <Link href="/login">Sign in</Link>
          </Button>
        )}
      </div>
    </main>
  );
};
