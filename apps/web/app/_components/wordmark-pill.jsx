import Link from "next/link";

import { Wordmark } from "@workspace/ui/components/wordmark";
import { cn } from "@workspace/ui/lib/utils";

// The focus ring sits on a band of surface, because ink alone vanishes
// against the night sky.
export const WordmarkPill = ({ className }) => {
  return (
    <Link
      href="/"
      className={cn(
        "bg-glass backdrop-blur-glass shadow-glass rounded-pill focus-visible:ring-surface inline-flex items-center py-[7px] pr-[18px] pl-[9px] focus-visible:ring-6",
        className,
      )}
    >
      <Wordmark className="text-[27px]" />
    </Link>
  );
};
