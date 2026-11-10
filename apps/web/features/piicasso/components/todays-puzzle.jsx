import { Eyebrow } from "@workspace/ui/components/eyebrow";

import { HowToPlay } from "@/features/piicasso/components/how-to-play";
import { Puzzle } from "@/features/piicasso/components/puzzle";
import { TopBar } from "@/features/piicasso/components/top-bar";

/**
 * @param {object} props
 * @param {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle | null} props.puzzle
 *   Today's puzzle as the player sees it, or `null` while piicasso has none.
 * @param {boolean} props.hasEverGuessed On any puzzle, not only today's.
 */
export function TodaysPuzzle({ puzzle, hasEverGuessed }) {
  return (
    <>
      <TopBar>
        <HowToPlay opensByItself={puzzle !== null && !hasEverGuessed} />
      </TopBar>
      <main className="mx-auto flex w-full max-w-4xl flex-1 flex-col items-center justify-center gap-6 px-4 pt-4 pb-16 text-center">
        {puzzle ? (
          <>
            {/* Undoes the narrower stretch every heading takes from the
                hub's display face, which the eyebrow keeps. */}
            <Eyebrow
              as="h1"
              className="glass-pill px-[14px] py-[7px] font-stretch-normal"
            >
              Puzzle #{puzzle.number}
            </Eyebrow>
            <Puzzle key={puzzle.id} puzzle={puzzle} />
          </>
        ) : (
          <h1 className="piicasso-face text-[40px]/[1.08] tracking-[-0.02em] text-balance md:text-[64px]/[1.08]">
            There&apos;s no puzzle today.
          </h1>
        )}
      </main>
    </>
  );
}
