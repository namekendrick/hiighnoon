import { cn } from "@workspace/ui/lib/utils";

function Eyebrow({ className, children, as: Component = "span", ...props }) {
  return (
    <Component
      data-slot="eyebrow"
      className={cn("eyebrow", className)}
      {...props}
    >
      {children}
    </Component>
  );
}

export { Eyebrow };
