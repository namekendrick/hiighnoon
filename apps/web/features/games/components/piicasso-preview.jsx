import { cn } from "@workspace/ui/lib/utils";

const PHRASE = "GOLDEN HOUR";
const GIVEN_LETTER_INDEXES = new Set([1, 4, 8]);

/**
 * piicasso's preview: three canvases lean together over the tiles of a phrase
 * with a few of its letters shown. While it plays, the canvases bounce in turn
 * and the hidden letters flip in and out, one tile after another.
 */
export function PiicassoPreview() {
  return (
    <>
      <span className="bg-piicasso-splat-ochre absolute -top-[18%] -left-[6%] aspect-square w-[40cqi] rounded-[42%_58%_63%_37%/41%_44%_56%_59%] opacity-55" />
      <span className="bg-piicasso-splat-teal absolute top-[30%] -right-[6%] aspect-square w-[28cqi] rounded-[42%_58%_63%_37%/41%_44%_56%_59%] opacity-55" />
      {/* The canvases and tiles stand in front of the shade a game card lays
          behind its text, which reaches up into the scene on short cards. */}
      <div className="absolute bottom-[24%] left-1/2 z-1 flex h-[min(50%,32cqi)] -translate-x-1/2">
        <Canvas className="bg-piicasso-blocks-line grid translate-x-[11%] translate-y-[4%] -rotate-10 grid-cols-[2fr_1fr] grid-rows-[1.5fr_1fr_0.6fr] gap-[3px]">
          <span className="bg-piicasso-blocks-red row-span-2" />
          <span className="bg-piicasso-blocks-cream" />
          <span className="bg-piicasso-blocks-blue" />
          <span className="bg-piicasso-blocks-cream" />
          <span className="bg-piicasso-blocks-yellow" />
        </Canvas>
        <Canvas className="bg-piicasso-fields-ground z-1 -translate-y-[3%] [--bounce-delay:0.2s]">
          <span className="absolute inset-x-[10%] inset-y-[12%] flex flex-col gap-[8%]">
            <span className="bg-piicasso-fields-upper flex-[1.3] rounded-[3px] blur-[1.2px]" />
            <span className="bg-piicasso-fields-lower flex-1 rounded-[3px] blur-[1.2px]" />
          </span>
        </Canvas>
        <Canvas className="bg-piicasso-swirl -translate-x-[11%] translate-y-[5%] rotate-9 [--bounce-delay:0.4s]" />
      </div>
      <div className="absolute bottom-[2%] left-1/2 z-1 flex -translate-x-1/2 gap-[4px] @max-[380px]:hidden">
        {[...PHRASE].map((letter, index) =>
          letter === " " ? (
            <span key={index} className="w-[10px]" />
          ) : (
            <PhraseTile
              key={index}
              letter={letter}
              shown={GIVEN_LETTER_INDEXES.has(index)}
              flipDelay={index * 200}
            />
          ),
        )}
      </div>
    </>
  );
}

/**
 * @param {{ className?: string, children?: import("react").ReactNode }} props
 */
function Canvas({ className, children }) {
  return (
    <span
      className={cn(
        "border-piicasso-frame shadow-canvas group-data-[playing=true]/preview:animate-canvas-bounce relative aspect-3/4 h-full overflow-hidden rounded-[10px] border-[length:min(7px,1.6cqi)]",
        className,
      )}
    >
      {children}
    </span>
  );
}

/**
 * A hidden letter's tile stays blank until the preview plays, then flips its
 * letter in and out, starting `flipDelay` milliseconds late.
 *
 * @param {{ letter: string, shown: boolean, flipDelay: number }} props
 */
function PhraseTile({ letter, shown, flipDelay }) {
  return (
    <span
      style={shown ? undefined : { "--flip-delay": `${flipDelay}ms` }}
      className={cn(
        "shadow-phrase-tile font-piicasso text-piicasso-ink grid h-[32px] w-[28px] place-items-center rounded-[8px] text-[18px] font-extrabold italic [font-variation-settings:'SOFT'_100,'WONK'_1]",
        shown
          ? "bg-piicasso-tile"
          : "bg-piicasso-tile-blank group-data-[playing=true]/preview:animate-letter-flip",
      )}
    >
      <span
        className={cn(
          !shown &&
            "group-data-[playing=true]/preview:animate-letter-show opacity-0",
        )}
      >
        {letter}
      </span>
    </span>
  );
}
