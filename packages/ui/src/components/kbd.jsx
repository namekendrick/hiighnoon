import { cn } from "@workspace/ui/lib/utils";

function Kbd({ className, children, ...props }) {
  return (
    <kbd
      data-slot="kbd"
      className={cn(
        "border-border-strong bg-card text-fg-2 inline-flex h-[19px] min-w-[18px] items-center justify-center rounded-[5px] border border-b-2 px-[5px] font-mono text-[10px] leading-none whitespace-nowrap select-none",
        className,
      )}
      {...props}
    >
      {children}
    </kbd>
  );
}

export { Kbd };
