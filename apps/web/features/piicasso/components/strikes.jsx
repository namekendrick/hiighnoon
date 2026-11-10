import { cn } from "@workspace/ui/lib/utils";

import { MAX_STRIKES } from "@/features/piicasso/lib/guessing";

/**
 * @param {{ strikes: number }} props The strikes used.
 */
export function Strikes({ strikes }) {
  return (
    <p className="flex items-center gap-[10px]">
      <span className="sr-only">{`${strikes} of ${MAX_STRIKES} strikes`}</span>
      {Array.from({ length: MAX_STRIKES }, (_, index) => (
        <span
          key={index}
          aria-hidden="true"
          className={cn(
            "size-[18px] rounded-[58%_42%_50%_50%/50%_56%_44%_50%] border-[2.5px]",
            index < strikes
              ? "bg-piicasso-pink border-piicasso-pink"
              : "border-fg-2",
          )}
        />
      ))}
    </p>
  );
}
