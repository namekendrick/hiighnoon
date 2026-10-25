import Link from "next/link";

import { Wordmark } from "@workspace/ui/components/wordmark";
import { cn } from "@workspace/ui/lib/utils";

/**
 * The wordmark in a pill that goes home. `compact` shrinks it to the mark on
 * phones, for a top bar with more to fit.
 *
 * @param {{ compact?: boolean, className?: string }} props
 */
export const WordmarkPill = ({ compact = false, className }) => {
  return (
    <Link
      href="/"
      className={cn(
        "glass-pill focus-visible:focus-band inline-flex items-center py-[7px] pr-[18px] pl-[9px]",
        compact && "max-md:pr-[9px]",
        className,
      )}
    >
      <Wordmark compact={compact} className="text-[27px]" />
    </Link>
  );
};
