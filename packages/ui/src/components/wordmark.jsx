import { APP_NAME } from "@workspace/config";
import { IiWord } from "@workspace/ui/components/ii-word";
import { BrandMark } from "@workspace/ui/icons/brand-mark";
import { cn } from "@workspace/ui/lib/utils";

/**
 * The mark beside the product name, in the current text colour. Size it with
 * a text-size utility, which scales the mark, gap and dots; the dots hop when
 * the wordmark or a link around it is hovered. `compact` shows only the mark
 * below the md breakpoint, and keeps the name for screen readers.
 *
 * @param {import("react").ComponentProps<"span"> & { compact?: boolean }} props
 */
function Wordmark({ compact = false, className, ...props }) {
  return (
    <span
      data-slot="wordmark"
      className={cn(
        "group/wordmark font-display tracking-wordmark inline-flex items-center gap-[0.37em] font-extrabold font-stretch-88%",
        className,
      )}
      {...props}
    >
      <BrandMark className="size-[1.26em] shrink-0" aria-hidden="true" />
      <IiWord
        text={APP_NAME}
        className={cn("leading-none", compact && "max-md:sr-only")}
        dots={
          <>
            <span className="bg-sun group-hover/wordmark:animate-hop in-[a:hover]:animate-hop absolute bottom-[0.76em] left-[28%] size-[0.21em] -translate-x-1/2 rounded-full" />
            <span className="bg-pop group-hover/wordmark:animate-hop-delayed in-[a:hover]:animate-hop-delayed absolute bottom-[0.76em] left-[78%] size-[0.21em] -translate-x-1/2 rounded-full" />
          </>
        }
      />
    </span>
  );
}

export { Wordmark };
