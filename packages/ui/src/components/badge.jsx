import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "@workspace/ui/lib/utils";

const badgeVariants = cva(
  "inline-flex items-center justify-center rounded-pill border px-3.5 h-[33px] text-sm font-bold leading-none w-fit whitespace-nowrap shrink-0 [&>svg]:size-3.5 gap-1.5 [&>svg]:pointer-events-none outline-none focus-visible:focus-ring aria-invalid:border-danger transition-[color,box-shadow] overflow-hidden",
  {
    variants: {
      variant: {
        default:
          "border-transparent bg-primary text-primary-foreground [a&]:hover:bg-primary/90",
        soft: "border-transparent bg-brand text-on-brand [a&]:hover:bg-brand-hover",
        secondary:
          "border-transparent bg-secondary text-secondary-foreground [a&]:hover:bg-foreground/10",
        destructive:
          "border-transparent bg-destructive text-destructive-foreground [a&]:hover:bg-destructive/90",
        outline:
          "text-fg-2 border-border [a&]:hover:bg-foreground/6 [a&]:hover:text-foreground",
        success:
          "border-transparent bg-success-bg text-success [a&]:hover:bg-success-bg/80",
        warning:
          "border-transparent bg-warning-bg text-warning [a&]:hover:bg-warning-bg/80",
        danger:
          "border-transparent bg-danger-bg text-danger [a&]:hover:bg-danger-bg/80",
        info: "border-transparent bg-info-bg text-info [a&]:hover:bg-info-bg/80",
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
