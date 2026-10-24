import { ArrowUpRight } from "lucide-react";

import { cn } from "@workspace/ui/lib/utils";

/**
 * The game card around it is the link, so it's decorative and hidden from
 * assistive technology.
 *
 * @param {import("react").ComponentProps<"span"> & { active?: boolean }} props
 */
function PlayButton({ active = false, className, ...props }) {
  return (
    <span
      data-slot="play-button"
      aria-hidden="true"
      className={cn(
        "bg-chip text-chip-ink shadow-chip duration-play ease-spring grid size-[76px] place-items-center rounded-full transition-transform",
        active && "motion-safe:scale-110",
        className,
      )}
      {...props}
    >
      <ArrowUpRight
        className={cn(
          "duration-play ease-spring size-[30px] transition-transform",
          active && "motion-safe:rotate-45",
        )}
      />
    </span>
  );
}

export { PlayButton };
