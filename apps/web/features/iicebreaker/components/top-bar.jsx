import Link from "next/link";

import { GameLogotype } from "@workspace/ui/components/game-logotype";

import { TopBarFrame } from "@/app/_components/top-bar-frame";
import { WordmarkPill } from "@/app/_components/wordmark-pill";
import { iicebreakerRoute } from "@/constants/routes";
import { IICEBREAKER } from "@/features/iicebreaker/lib/game";

/**
 * iicebreaker's top bar: the wordmark pill, which goes home, and the game's
 * logotype, which goes to `/iicebreaker`, with `children` at its right.
 *
 * @param {{ children?: import("react").ReactNode }} props
 */
export function TopBar({ children }) {
  return (
    <TopBarFrame>
      <div className="flex min-w-0 items-center gap-[10px]">
        <WordmarkPill compact />
        <Link
          href={iicebreakerRoute}
          className="bg-game text-game-ink rounded-pill shadow-glass focus-visible:focus-band inline-flex h-[47px] items-center px-[14px] text-[20px] md:px-[16px] md:text-[24px]"
        >
          <GameLogotype slug={IICEBREAKER.slug} name={IICEBREAKER.name} />
        </Link>
      </div>
      {children}
    </TopBarFrame>
  );
}
