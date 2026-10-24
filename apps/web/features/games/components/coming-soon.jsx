import Link from "next/link";

import { buttonVariants } from "@workspace/ui/components/button";
import { Card } from "@workspace/ui/components/card";
import { GameLogotype } from "@workspace/ui/components/game-logotype";
import { SkyBackdrop } from "@workspace/ui/components/sky-backdrop";

import { WordmarkPill } from "@/app/_components/wordmark-pill";
import { LANDING } from "@/constants/routes";
import { GamePreview } from "@/features/games/components/game-preview";

/**
 * @param {{ game: import("@/features/games/lib/registry").Game }} props
 */
export function ComingSoon({ game }) {
  return (
    <SkyBackdrop className="flex flex-col items-center justify-center gap-6 p-6">
      <WordmarkPill />
      <main className="flex w-full max-w-md flex-col gap-4">
        <div
          data-game={game.slug}
          className="bg-game rounded-game shadow-game @container relative h-[340px] overflow-hidden"
        >
          <GamePreview
            game={game}
            playing
            className="absolute inset-x-0 top-0 bottom-[30%]"
          />
          <h1 className="text-game-ink from-game-shade absolute inset-x-0 bottom-0 bg-linear-to-t from-[calc(100%-56px)] to-transparent px-[30px] pt-[56px] pb-[28px] text-[clamp(30px,12cqi,112px)] leading-[0.95]">
            <GameLogotype slug={game.slug} name={game.name} />
          </h1>
        </div>
        <Card className="items-center gap-3 px-8 py-8 text-center">
          <h2 className="text-4xl">Coming soon</h2>
          <p className="text-muted-foreground text-pretty">{game.tagline}</p>
          <Link
            href={LANDING}
            className={buttonVariants({ className: "mt-3" })}
          >
            See all games
          </Link>
        </Card>
      </main>
    </SkyBackdrop>
  );
}
