import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "@workspace/ui/lib/utils";

const buttonVariants = cva(
  "inline-flex items-center justify-center gap-1.5 whitespace-nowrap rounded-md font-medium transition-colors disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-4 shrink-0 [&_svg]:shrink-0 outline-none focus-visible:ring-[3px] focus-visible:ring-brand-tint focus-visible:border-border-focus aria-invalid:ring-danger/20 aria-invalid:border-danger",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground hover:bg-brand-hover active:bg-brand-press",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-foreground/8",
        outline:
          "border border-border bg-card text-foreground hover:bg-foreground/6",
        ghost: "text-foreground hover:bg-foreground/8",
        ink: "bg-ink text-cream hover:bg-ink-2 dark:bg-cream dark:text-ink dark:hover:bg-cream/90",
        destructive:
          "bg-danger-bg text-danger border border-danger/20 hover:bg-danger hover:text-cream hover:border-danger",
        amber:
          "bg-warning-bg text-warning border border-warning/20 hover:bg-warning hover:text-cream hover:border-warning",
        link: "text-primary underline-offset-4 hover:underline hover:text-brand-press",
      },
      size: {
        default: "h-8 px-3 text-[13px]",
        sm: "h-7 px-2.5 text-[12px] gap-1 rounded-[5px]",
        lg: "h-10 px-4 text-sm gap-2 rounded-lg",
        icon: "size-8",
        "icon-sm": "size-7",
        "icon-lg": "size-10",
      },
    },
    defaultVariants: {
      variant: "default",
      size: "default",
    },
  },
);

function Button({ className, variant, size, asChild = false, ...props }) {
  const Comp = asChild ? Slot : "button";

  return (
    <Comp
      data-slot="button"
      className={cn(buttonVariants({ variant, size }), className)}
      {...props}
    />
  );
}

export { Button, buttonVariants };
