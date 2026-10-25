import { cn } from "@workspace/ui/lib/utils";

// Each blob is lopsided, so its turn shows, and runs a cycle of its own
// length, the second backwards, so the three never fall into step.
const BLOBS = [
  {
    className:
      "bg-iicebreaker-blob-1 top-[4%] -left-[6%] size-[clamp(260px,34vw,440px)]",
    float: { "--float-duration": "6s" },
  },
  {
    className:
      "bg-iicebreaker-blob-2 top-[18%] -right-[8%] size-[clamp(280px,38vw,500px)]",
    float: { "--float-duration": "8s", "--float-direction": "reverse" },
  },
  {
    className:
      "bg-iicebreaker-blob-3 bottom-[2%] left-[24%] size-[clamp(300px,42vw,560px)]",
    float: { "--float-duration": "7s", "--float-delay": "0.5s" },
  },
];

/**
 * The ground, with soft blobs in iicebreaker's colours drifting and turning
 * under a frost. The blobs stay put while the page scrolls.
 *
 * @param {import("react").ComponentProps<"div">} props
 */
export function BlobBackdrop({ className, children, ...props }) {
  return (
    <div className={cn("relative isolate min-h-svh", className)} {...props}>
      {/* The layer paints the ground itself, because its z-index isolates
          it: the blobs blend only with what's inside it. */}
      <div
        aria-hidden="true"
        className="bg-background pointer-events-none fixed inset-0 -z-10 overflow-hidden"
      >
        {BLOBS.map(({ className, float }) => (
          <span
            key={className}
            className={cn(
              "animate-float absolute rounded-[44%_56%_62%_38%/48%_42%_58%_52%] mix-blend-multiply blur-3xl dark:mix-blend-screen",
              className,
            )}
            style={float}
          />
        ))}
        <span className="bg-iicebreaker-frost absolute inset-0" />
      </div>
      {children}
    </div>
  );
}
