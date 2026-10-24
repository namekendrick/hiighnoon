/**
 * The preview of a game without one of its own: a sphere, a cube and a ring
 * that bob gently. A game that isn't live also gets a "soon!" sticker, which
 * wiggles while the preview plays.
 *
 * @param {{ game: import("@/features/games/lib/registry").Game }} props
 */
export function PlaceholderPreview({ game }) {
  return (
    // No taller than the card is wide, so on a narrow card the scene shrinks
    // to a square rather than outgrowing the card's sides.
    <span className="absolute inset-0 my-auto h-[min(100%,100cqi)]">
      <span className="shadow-toy animate-bob from-toy via-game-end to-game-start absolute top-[20%] left-[18%] aspect-square h-[46%] rounded-full bg-radial-[circle_at_32%_28%] from-6% via-30% to-75%" />
      <span className="shadow-toy animate-bob from-game-end to-toy-shade absolute top-[10%] left-[52%] aspect-square h-[34%] rotate-18 rounded-[24%] bg-linear-150 [--bob-delay:-1.2s]" />
      <span className="animate-bob border-toy-shade absolute top-[44%] left-[64%] aspect-square h-[34%] rounded-full border-[10px] [--bob-delay:-2.2s]" />
      {!game.live && (
        <span className="bg-sticker text-sticker-ink shadow-chip display-face group-data-[playing=true]/preview:animate-wiggle absolute top-[18%] right-[10%] rotate-8 rounded-[12px] px-[14px] py-[6px] text-[20px] leading-[1.2]">
          soon!
        </span>
      )}
    </span>
  );
}
