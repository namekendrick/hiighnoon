import { Slot } from "@radix-ui/react-slot";
import { cva } from "class-variance-authority";

import { cn } from "@workspace/ui/lib/utils";

// The grow on hover sits behind `motion-safe:`. The hub's reduced-motion rule
// stops the scale transition, so an ungated scale would still jump to 1.05.
const buttonVariants = cva(
  "inline-flex items-center justify-center gap-2 whitespace-nowrap rounded-pill font-750 transition-[color,background-color,border-color,scale] duration-grow ease-spring motion-safe:hover:scale-105 disabled:pointer-events-none disabled:opacity-50 [&_svg]:pointer-events-none [&_svg:not([class*='size-'])]:size-[1.125em] shrink-0 [&_svg]:shrink-0 outline-none focus-visible:focus-ring aria-invalid:border-danger",
  {
    variants: {
      variant: {
        default:
          "bg-primary text-primary-foreground shadow-button hover:bg-primary/90",
        soft: "bg-brand text-on-brand hover:bg-brand-hover active:bg-brand-press",
        glass: "glass-pill",
        secondary:
          "bg-secondary text-secondary-foreground hover:bg-foreground/10",
        outline:
          "border border-border bg-card text-foreground hover:bg-foreground/6",
        ghost: "text-foreground hover:bg-foreground/8",
        destructive:
          "bg-danger-bg text-danger border border-danger/20 hover:bg-danger hover:text-destructive-foreground hover:border-danger",
        link: "text-primary underline-offset-4 hover:underline motion-safe:hover:scale-100",
      },
      size: {
        default: "h-[46px] px-6 text-control",
        sm: "h-[36px] px-4 text-sm gap-1.5",
        lg: "h-[52px] px-8 text-control",
        icon: "size-[46px] text-control",
        "icon-sm": "size-[36px] text-sm",
        "icon-lg": "size-[52px] text-control",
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
