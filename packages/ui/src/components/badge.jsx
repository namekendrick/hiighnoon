import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "@workspace/ui/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-full border px-2 h-5 text-[10.5px] font-medium leading-none w-fit whitespace-nowrap shrink-0 [&>svg]:size-3 gap-1 [&>svg]:pointer-events-none focus-visible:border-border-focus focus-visible:ring-brand-tint focus-visible:ring-[3px] aria-invalid:ring-danger/20 aria-invalid:border-danger transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground [a&]:hover:bg-brand-hover",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-foreground/8",
        destructive:
          "border-transparent bg-destructive text-cream [a&]:hover:bg-destructive/90 focus-visible:ring-danger/20",
        outline:
          "text-fg-2 border-border [a&]:hover:bg-foreground/6 [a&]:hover:text-foreground",
        mint: "border-transparent bg-brand-tint text-success [a&]:hover:bg-brand-tint/80",
        amber:
          "border-transparent bg-warning-bg text-warning [a&]:hover:bg-warning-bg/80",
        rose: "border-transparent bg-danger-bg text-danger [a&]:hover:bg-danger-bg/80",
        sky: "border-transparent bg-info-bg text-info [a&]:hover:bg-info-bg/80",
        ink: "border-transparent bg-ink text-cream [a&]:hover:bg-ink-2",
        mono: "border-transparent bg-secondary text-fg-2 font-mono [a&]:hover:bg-foreground/8",
      },
    },
    defaultVariants: {
      variant: "default",
    },
  },
);

function Badge({ className, variant, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "span";

  return (
    <Comp
      data-slot="badge"
      className={cn(badgeVariants({ variant }), className)}
      {...props}
    />
  );
}

export { Badge, badgeVariants };
