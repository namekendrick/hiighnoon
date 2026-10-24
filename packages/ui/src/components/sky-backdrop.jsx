"use client";

import { useLocalHour } from "@workspace/ui/hooks/use-local-hour";
import { hourOrNoon } from "@workspace/ui/lib/local-hour";
import { skyAt } from "@workspace/ui/lib/sky";
import { cn } from "@workspace/ui/lib/utils";

const CLOUDS = [
  { top: "9%", size: 1, duration: "110s", delay: "-30s", stillLeft: "6%" },
  { top: "24%", size: 0.7, duration: "140s", delay: "-90s", stillLeft: "62%" },
  { top: "4%", size: 0.55, duration: "160s", delay: "-10s", stillLeft: "40%" },
  { top: "32%", size: 1.2, duration: "180s", delay: "-140s", stillLeft: "78%" },
];

/**
 * Follows the browser's clock, showing noon until the clock is known and then
 * easing to the local sky; dark stays on the night sky with stars. Children
 * sit on top, with their text on glass or surface, never on the sky itself.
 *
 * @param {import("react").ComponentProps<"div"> & {
 *   hour?: import("@workspace/ui/lib/local-hour").LocalHour | null,
 * }} props `hour` drives the sky instead of the clock.
 */
function SkyBackdrop({ hour, className, style, children, ...props }) {
  const hasHour = Number.isFinite(hour);
  const localHour = useLocalHour(!hasHour);
  const sky = skyAt(hasHour ? hour : hourOrNoon(localHour));

  return (
    <div
      data-slot="sky-backdrop"
      className={cn(
        "duration-sky ease-soft relative isolate min-h-svh overflow-x-clip bg-[linear-gradient(180deg,var(--sky-top),var(--sky-horizon)_62svh)] transition-[--sky-top,--sky-horizon]",
        className,
      )}
      style={{ ...style, "--sky-top": sky.top, "--sky-horizon": sky.horizon }}
      {...props}
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 -z-10 hidden bg-[linear-gradient(180deg,var(--sky-night-top),var(--sky-night-horizon)_62svh)] dark:block"
      >
        <div className="stars h-[60svh]" />
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-0 top-0 -z-10 h-[60svh] overflow-hidden"
      >
        {CLOUDS.map((cloud) => (
          <span
            key={cloud.top}
            className="bg-cloud rounded-pill animate-drift before:rounded-pill after:rounded-pill absolute left-0 before:absolute before:bottom-[40%] before:left-[18%] before:h-[120%] before:w-[42%] before:bg-inherit after:absolute after:bottom-[30%] after:left-[48%] after:h-[95%] after:w-[34%] after:bg-inherit motion-reduce:left-(--still-left)"
            style={{
              top: cloud.top,
              width: 230 * cloud.size,
              height: 64 * cloud.size,
              "--still-left": cloud.stillLeft,
              "--drift-duration": cloud.duration,
              "--drift-delay": cloud.delay,
            }}
          />
        ))}
      </div>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[-10%] top-[63svh] bottom-0 -z-10 rounded-t-[50%_90px] bg-[linear-gradient(180deg,var(--ground-edge),var(--ground)_90px)]"
      />
      {children}
    </div>
  );
}

export { SkyBackdrop };
