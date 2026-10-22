import { cn } from "@workspace/ui/lib/utils";

function Eyebrow({ className, children, as: Component = "span", ...props }) {
  return (
    <Component
      data-slot="eyebrow"
      className={cn(
        "text-fg-3 font-mono text-[11px] font-medium tracking-[0.08em] uppercase",
        className,
      )}
      {...props}
    >
      {children}
    </Component>
  );
}

export { Eyebrow };
