import { cn } from "@workspace/ui/lib/utils";

// Made-up answers, in the order they pop up. The left-hand ones sit low
// enough to clear a game card's first status chip, which holds its place in
// the top-left corner with reduced motion.
const ANSWERS = [
  {
    text: "Fluent Portuguese",
    initials: "MA",
    place: "top-[27%] left-[6%]",
    color: "bg-iicebreaker-lemon",
  },
  {
    text: "Juggling 🤹",
    initials: "JO",
    place: "top-[10%] left-[62%]",
    color: "bg-iicebreaker-candy",
  },
  {
    text: "Pasta from scratch 🍝",
    initials: "PR",
    place: "top-[36%] left-[60%]",
    color: "bg-iicebreaker-mint",
  },
  {
    text: "Sleep. Just sleep.",
    initials: "DE",
    place: "top-[48%] left-[4%]",
    color: "bg-iicebreaker-lilac",
  },
];

const AVATAR_FACE =
  "font-display group-data-[playing=true]/preview:animate-reveal absolute inset-0 grid place-items-center rounded-full text-[0.65em] font-extrabold backface-hidden";

/**
 * iicebreaker's preview: an ice-cube mascot that bobs at rest, and squishes
 * while it plays as the answers pop up and turn their "?" avatars to their
 * authors' initials. Its still frame shows the answers with their "?".
 */
export function IicebreakerPreview() {
  return (
    <>
      <span className="sparkles absolute inset-x-0 top-0 -bottom-[80%]" />
      {/* On a tall, narrow card the mascot stops growing at about half the
          card's width, so it fits and the answers beside it keep clear of
          its face. */}
      <span className="animate-mascot-bob absolute inset-x-0 top-[16%] mx-auto aspect-square h-[min(66%,52cqi)] -rotate-6">
        <span className="shadow-mascot from-iicebreaker-mascot-light via-iicebreaker-mascot to-iicebreaker-mascot-deep group-data-[playing=true]/preview:animate-squish absolute inset-0 rounded-[27%] bg-linear-150 via-38%">
          <span className="bg-iicebreaker-mascot-light/95 absolute top-[11%] left-[13%] h-[36%] w-[18%] rotate-18 rounded-full" />
          <span className="absolute inset-x-[31%] top-[40%] flex justify-between">
            <span className="bg-iicebreaker-mascot-face animate-blink aspect-[0.78] w-[19%] rounded-full" />
            <span className="bg-iicebreaker-mascot-face animate-blink aspect-[0.78] w-[19%] rounded-full" />
          </span>
          <span className="bg-iicebreaker-mascot-face absolute top-[57%] left-1/2 h-[9%] w-[17%] -translate-x-1/2 rounded-b-full" />
          <span className="absolute inset-x-[17%] top-[52%] flex h-[12%] justify-between">
            <span className="from-iicebreaker-mascot-cheek/85 w-[24%] bg-radial-[closest-side] to-transparent" />
            <span className="from-iicebreaker-mascot-cheek/85 w-[24%] bg-radial-[closest-side] to-transparent" />
          </span>
        </span>
      </span>
      {/* A bubble is sized in em and shrinks with cards under about 560px wide,
          so the answers keep their places without running off the card or
          covering one another. */}
      {ANSWERS.map((answer, index) => (
        <span
          key={answer.initials}
          style={{ "--answer-index": index }}
          className={cn(
            "bg-iicebreaker-bubble text-iicebreaker-bubble-ink shadow-bubble font-iicebreaker group-data-[playing=true]/preview:animate-pop-up absolute inline-flex origin-bottom-left items-center gap-[0.5em] rounded-[1.2em_1.2em_1.2em_0.4em] py-[0.5em] pr-[0.5em] pl-[1em] text-[min(15px,2.7cqi)] font-semibold whitespace-nowrap motion-safe:group-data-[still=false]/preview:opacity-0 @max-[380px]:hidden",
            answer.place,
          )}
        >
          {answer.text}
          <span className="relative size-[1.75em] perspective-[200px]">
            <span
              className={cn(
                AVATAR_FACE,
                "bg-iicebreaker-mystery text-iicebreaker-mystery-ink",
              )}
            >
              ?
            </span>
            <span
              className={cn(
                AVATAR_FACE,
                "text-iicebreaker-bubble-ink rotate-y-180",
                answer.color,
              )}
            >
              {answer.initials}
            </span>
          </span>
        </span>
      ))}
    </>
  );
}
