import { cn } from "@workspace/ui/lib/utils";

// Longer text steps down, so a question of 200 characters, the longest a
// schedule allows, leaves the answer box in view on a phone.
const SIZES = [
  { upTo: 60, className: "text-[40px]/[1.08] md:text-[64px]/[1.08]" },
  { upTo: 100, className: "text-[34px]/[1.08] md:text-[54px]/[1.08]" },
  { upTo: 150, className: "text-[29px]/[1.1] md:text-[46px]/[1.1]" },
  { upTo: Infinity, className: "text-[25px]/[1.12] md:text-[40px]/[1.12]" },
];

/**
 * A page's headline in iicebreaker's face, which fades and rises into view.
 *
 * @param {{ children: string, className?: string }} props
 */
export function Headline({ children, className }) {
  const size = SIZES.find(({ upTo }) => children.length <= upTo)?.className;

  return (
    <h1
      className={cn(
        // Overrides the family, width and tracking every heading takes from
        // the hub's display face.
        "font-iicebreaker animate-in fade-in-0 slide-in-from-bottom-8 animation-duration-500 ease-soft font-bold tracking-[-0.01em] text-balance font-stretch-normal",
        size,
        className,
      )}
    >
      {children}
    </h1>
  );
}
