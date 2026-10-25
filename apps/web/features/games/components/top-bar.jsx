import { Settings } from "lucide-react";
import Link from "next/link";

import { buttonVariants } from "@workspace/ui/components/button";

import { TopBarFrame } from "@/app/_components/top-bar-frame";
import { WordmarkPill } from "@/app/_components/wordmark-pill";
import { settingsRoute } from "@/constants/routes";
import { isRegistered } from "@/features/players/lib/player-from-session";

/**
 * @param {{
 *   player: import("@/features/players/lib/player-from-session").Player | null,
 * }} props
 */
export function TopBar({ player }) {
  return (
    <TopBarFrame>
      <WordmarkPill />
      <div className="flex items-center gap-[10px]">
        {player && (
          <Link
            href={settingsRoute("profile")}
            className={buttonVariants({
              variant: "glass",
              className: "focus-visible:focus-band max-md:w-[46px] max-md:px-0",
            })}
          >
            <Settings aria-hidden="true" className="md:hidden" />
            <span className="max-md:sr-only">Settings</span>
          </Link>
        )}
        {!isRegistered(player) && (
          <Link
            href="/login"
            className={buttonVariants({
              className: "focus-visible:focus-band",
            })}
          >
            Sign in
          </Link>
        )}
      </div>
    </TopBarFrame>
  );
}
