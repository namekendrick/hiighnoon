import { cn } from "@workspace/ui/lib/utils";

const WASHES = [
  "bg-game-end -top-[10%] -right-[12%] size-[clamp(300px,44vw,620px)]",
  "bg-game-start -bottom-[8%] -left-[10%] size-[clamp(300px,48vw,660px)]",
];

const SPLATS = [
  "bg-piicasso-splat-ochre top-[6%] -left-[6%] size-[clamp(180px,24vw,340px)]",
  "bg-piicasso-splat-teal top-[38%] -right-[6%] size-[clamp(140px,18vw,260px)] rotate-45",
  "bg-piicasso-pink right-[22%] bottom-[6%] size-[clamp(90px,10vw,150px)] -rotate-30",
];

/**
 * Its washes take their colours from the `data-game` it's given.
 *
 * @param {import("react").ComponentProps<"div">} props
 */
export function PaintBackdrop({ className, children, ...props }) {
  return (
    <div className={cn("relative isolate min-h-svh", className)} {...props}>
      {/* The layer paints the ground itself, because its z-index isolates
          it: the washes blend only with what's inside it. */}
      <div
        aria-hidden="true"
        className="bg-background pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {WASHES.map((className) => (
          <span
            key={className}
            className={cn(
              "absolute rounded-full opacity-70 mix-blend-multiply blur-3xl dark:mix-blend-screen",
              className,
            )}
          />
        ))}
        <span className="bg-piicasso-frost absolute inset-0" />
        {/* Over the frost, which would muddy them in dark. At these
            opacities ink holds 5:1 or more over a splat in both themes. */}
        {SPLATS.map((className) => (
          <span
            key={className}
            className={cn(
              "absolute rounded-[42%_58%_63%_37%/41%_44%_56%_59%] opacity-55 dark:opacity-40",
              className,
            )}
          />
        ))}
      </div>
      {children}
    </div>
  );
}
