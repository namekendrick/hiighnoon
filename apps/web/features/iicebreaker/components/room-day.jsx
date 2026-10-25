"use client";

import { Eyebrow } from "@workspace/ui/components/eyebrow";
import { useCurrentMinute } from "@workspace/ui/hooks/use-current-minute";

import { dayLabel } from "@/features/iicebreaker/lib/day-label";
import { calendarDateIn } from "@/features/players/lib/local-date";

/**
 * The day a closed room was from, such as "Yesterday".
 *
 * @param {object} props
 * @param {string} props.date `YYYY-MM-DD`, the room's date.
 * @param {string} props.viewerDate `YYYY-MM-DD`, the viewer's local date when
 *   the page rendered.
 */
export function RoomDay({ date, viewerDate }) {
  // The page's date until the browser's clock is read, so the first render
  // matches the server's, and then the browser's own, which turns over at its
  // midnight.
  const now = useCurrentMinute();
  const today = now
    ? calendarDateIn(Intl.DateTimeFormat().resolvedOptions().timeZone, now)
    : viewerDate;

  return (
    <Eyebrow as="p" className="glass-pill self-start px-[14px] py-[7px]">
      <time dateTime={date}>{dayLabel(date, today)}</time>
    </Eyebrow>
  );
}
