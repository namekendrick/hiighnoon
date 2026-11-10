import Link from "next/link";

import { GameLogotype } from "@workspace/ui/components/game-logotype";

import { TopBarFrame } from "@/app/_components/top-bar-frame";
import { WordmarkPill } from "@/app/_components/wordmark-pill";
import { piicassoRoute } from "@/constants/routes";
import { PIICASSO } from "@/features/piicasso/lib/game";

/**
 * @param {{ children?: import("react").ReactNode }} props `children` sit at
 *   the bar's right.
 */
export function TopBar({ children }) {
  return (
    <TopBarFrame>
      <div className="flex min-w-0 items-center gap-[10px]">
        <WordmarkPill compact />
        <Link
          href={piicassoRoute}
          className="bg-game text-game-ink rounded-pill shadow-glass focus-visible:focus-band inline-flex h-[47px] items-center px-[14px] text-[20px] md:px-[16px] md:text-[24px]"
        >
          <GameLogotype slug={PIICASSO.slug} name={PIICASSO.name} />
        </Link>
      </div>
      {children}
    </TopBarFrame>
  );
}
