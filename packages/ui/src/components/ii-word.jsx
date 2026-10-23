import { splitIi } from "@workspace/ui/lib/split-ii";
import { cn } from "@workspace/ui/lib/utils";

const DOTLESS_II = "\u0131\u0131";

/**
 * Draws the first "ii" in `text` as two dotless stems carrying `dots`, with
 * the plain name for screen readers. Text without "ii" renders as it is.
 *
 * Place each dot absolutely in the pair: across in % of its width, up in em
 * from its bottom edge. The pair pins its line-height to 1, so a text size set
 * around the word can't shift the dots.
 *
 * @param {import("react").ComponentProps<"span"> & {
 *   text: string,
 *   dots?: import("react").ReactNode,
 *   pairClassName?: string,
 * }} props
 */
function IiWord({ text, dots, className, pairClassName, ...props }) {
  const parts = splitIi(text);

  return (
    <span data-slot="ii-word" className={className} {...props}>
      {parts ? (
        <>
          <span className="sr-only">{text}</span>
          {/* A line may break on either side of an inline-block, even
              mid-word, so nowrap keeps the drawn name whole. */}
          <span aria-hidden="true" className="whitespace-nowrap">
            {parts.before}
            <span
              className={cn(
                "relative inline-block leading-none",
                pairClassName,
              )}
            >
              {DOTLESS_II}
              {dots}
            </span>
            {parts.after}
          </span>
        </>
      ) : (
        text
      )}
    </span>
  );
}

export { IiWord };
