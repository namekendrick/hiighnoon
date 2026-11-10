import { cn } from "@workspace/ui/lib/utils";

/**
 * @typedef {import("@/features/piicasso/lib/puzzle-for-player").ViewedPuzzle} ViewedPuzzle
 * @typedef {"picked" | "found" | "strike"} KeyMark
 */

const ROWS = ["QWERTYUIOP", "ASDFGHJKL", "ZXCVBNM"];

const KEY =
  "focus-visible:focus-band font-750 grid h-[46px] place-items-center rounded-[10px] text-[17px] transition-[background-color,color,opacity,translate] sm:h-[54px] sm:text-[20px]";

const AVAILABLE = "bg-glass text-ink shadow-glass";
const READY = "bg-game text-game-ink shadow-glass";

/** @type {Record<KeyMark, string>} */
const MARKED = {
  picked: cn(READY, "-translate-y-[3px]"),
  found: "bg-piicasso-splat-teal text-piicasso-ink",
  strike: cn(AVAILABLE, "opacity-40"),
};

/**
 * An unavailable key is `aria-disabled` rather than disabled, which keeps it in
 * the tab order and keeps focus on Guess while its guess is on its way.
 *
 * @param {object} props
 * @param {ViewedPuzzle["guesses"]} props.guesses
 * @param {string | null} props.picked
 * @param {boolean} props.isGuessing Whether a guess is on its way.
 * @param {(letter: string | null) => void} props.onPick Given `null` to clear
 *   the pick.
 * @param {() => void} props.onGuess
 */
export function Keyboard({ guesses, picked, isGuessing, onPick, onGuess }) {
  const guessed = new Map(
    guesses.map(({ letter, isFound }) => [
      letter,
      isFound ? "found" : "strike",
    ]),
  );
  const canGuess = picked !== null && !isGuessing;

  return (
    <div
      role="group"
      aria-label="Keyboard"
      aria-busy={isGuessing}
      className="grid w-full max-w-[520px] grid-cols-20 gap-x-[5px] gap-y-[8px] aria-busy:cursor-progress"
    >
      {ROWS.map((row, rowIndex) =>
        [...row].map((letter, index) => {
          const mark =
            guessed.get(letter) ?? (letter === picked ? "picked" : null);
          const isUnavailable = isGuessing || guessed.has(letter);

          return (
            <button
              key={letter}
              type="button"
              aria-label={mark ? `${letter}, ${mark}` : undefined}
              aria-disabled={isUnavailable}
              onClick={() => {
                if (!isUnavailable) onPick(letter === picked ? null : letter);
              }}
              className={cn(
                KEY,
                "col-span-2",
                // A key spans two of the twenty columns, so starting one
                // column in sets the middle row half a key in.
                rowIndex === 1 && index === 0 && "col-start-2",
                mark ? MARKED[mark] : AVAILABLE,
              )}
            >
              {letter}
            </button>
          );
        }),
      )}
      <button
        type="button"
        aria-label={picked ? `Guess ${picked}` : undefined}
        aria-disabled={!canGuess}
        onClick={() => {
          if (canGuess) onGuess();
        }}
        className={cn(
          KEY,
          "col-span-6",
          picked ? READY : cn(AVAILABLE, "opacity-50"),
        )}
      >
        Guess
      </button>
    </div>
  );
}
