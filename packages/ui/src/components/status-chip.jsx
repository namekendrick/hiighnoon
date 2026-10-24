import { cva } from "class-variance-authority";

import { cn } from "@workspace/ui/lib/utils";

const statusChipVariants = cva(
  "inline-flex items-center gap-[7px] whitespace-nowrap rounded-pill py-[9px] px-[15px] has-[svg]:pl-[11px] text-[13.5px] font-bold shadow-chip [&_svg]:size-[15px] [&_svg]:shrink-0",
  {
    variants: {
      variant: {
        default: "bg-chip text-chip-ink",
        inverse: "bg-chip-ink text-chip",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

/**
 * A short status on a game card, such as "Coming soon", with an optional icon
 * before its label. It looks the same in both themes, white with navy text or,
 * as `inverse`, navy with white.
 *
 * @param {import("react").ComponentProps<"span"> & {
 *   variant?: "default" | "inverse",
 * }} props
 */
function StatusChip({ className, variant, ...props }) {
  return (
    <span
      data-slot="status-chip"
      className={cn(statusChipVariants({ variant }), className)}
      {...props}
    />
  );
}

export { StatusChip };
