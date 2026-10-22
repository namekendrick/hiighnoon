import { APP_NAME } from "@workspace/config";
import { BrandMark } from "@workspace/ui/icons/brand-mark";
import { cn } from "@workspace/ui/lib/utils";

/**
 * The brand mark beside the product name, in the current text color. Size it
 * with a text-size utility: the mark and the gap scale with the font size.
 */
function Wordmark({ className, ...props }) {
  return (
    <span
      data-slot="wordmark"
      className={cn(
        "font-display inline-flex items-center gap-[0.4em] font-semibold tracking-tight",
        className,
      )}
      {...props}
    >
      <BrandMark className="size-[1.1em] shrink-0" aria-hidden="true" />
      <span className="leading-none">{APP_NAME}</span>
    </span>
  );
}

export { Wordmark };
