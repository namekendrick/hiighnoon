import { IiWord } from "@workspace/ui/components/ii-word";
import { cn } from "@workspace/ui/lib/utils";

// The dot heights are em up from the bottom of a pair set at line-height 0.95.
const LOGOTYPES = {
  iicebreaker: {
    className:
      "font-iicebreaker text-shadow-iicebreaker font-bold font-stretch-112% tracking-[-0.015em]",
    dots: (
      <>
        <span className="ice-cube absolute bottom-[0.66em] left-[28%] size-[0.165em] -translate-x-1/2 -rotate-8 rounded-[28%]" />
        <span className="ice-cube absolute bottom-[0.66em] left-[78%] size-[0.165em] -translate-x-1/2 -rotate-8 rounded-[28%]" />
      </>
    ),
  },
  piicasso: {
    className:
      "font-piicasso font-extrabold italic tracking-[-0.03em] [font-variation-settings:'SOFT'_100,'WONK'_1,'opsz'_144]",
    dots: (
      <>
        <span className="bg-piicasso-pink absolute bottom-[0.64em] left-[38%] h-[0.18em] w-[0.2em] -translate-x-1/2 rounded-[58%_42%_50%_50%/50%_56%_44%_50%]" />
        <span className="bg-piicasso-ochre absolute bottom-[0.64em] left-[86%] h-[0.18em] w-[0.2em] -translate-x-1/2 rounded-[58%_42%_50%_50%/50%_56%_44%_50%]" />
      </>
    ),
  },
};

const FALLBACK = {
  className: "display-face",
  dots: (
    <>
      <span className="absolute bottom-[0.76em] left-[28%] size-[0.15em] -translate-x-1/2 rounded-full bg-current" />
      <span className="absolute bottom-[0.76em] left-[78%] size-[0.15em] -translate-x-1/2 rounded-full bg-current" />
    </>
  ),
};

/**
 * A game's name in its logotype, picked by slug. A game without a logotype of
 * its own gets the hub face with round dots in the text colour. Size it with a
 * text-size utility.
 *
 * @param {import("react").ComponentProps<"span"> & {
 *   slug: string,
 *   name: string,
 * }} props
 */
function GameLogotype({ slug, name, className, ...props }) {
  const logotype = LOGOTYPES[slug] ?? FALLBACK;

  return (
    <IiWord
      data-slot="game-logotype"
      text={name}
      className={cn(logotype.className, className)}
      pairClassName="leading-[0.95]"
      dots={logotype.dots}
      {...props}
    />
  );
}

export { GameLogotype };
