import Link from "next/link";

import { Wordmark } from "@workspace/ui/components/wordmark";
import { cn } from "@workspace/ui/lib/utils";

export const WordmarkPill = ({ className }) => {
  return (
    <Link
      href="/"
      className={cn(
        "glass-pill focus-visible:focus-band inline-flex items-center py-[7px] pr-[18px] pl-[9px]",
        className,
      )}
    >
      <Wordmark className="text-[27px]" />
    </Link>
  );
};
