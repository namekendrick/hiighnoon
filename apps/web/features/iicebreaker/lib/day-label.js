import { DAY_MS } from "@/features/players/lib/local-date";

/**
 * The day a room was from, as a viewer on `viewerDate` reads it: "Today",
 * "Yesterday", the weekday for the rest of their past week, and otherwise the
 * date, with its year when it isn't theirs.
 *
 * @param {string} date `YYYY-MM-DD`, the room's date.
 * @param {string} viewerDate `YYYY-MM-DD`, the viewer's local date.
 * @returns {string}
 */
export function dayLabel(date, viewerDate) {
  const daysAgo = (Date.parse(viewerDate) - Date.parse(date)) / DAY_MS;

  if (daysAgo === 0) return "Today";
  if (daysAgo === 1) return "Yesterday";
  if (daysAgo > 1 && daysAgo < 7) return formatted(date, { weekday: "long" });

  const isViewersYear = date.slice(0, 4) === viewerDate.slice(0, 4);
  return formatted(date, {
    month: "short",
    day: "numeric",
    year: isViewersYear ? undefined : "numeric",
  });
}

/**
 * @param {string} date `YYYY-MM-DD`.
 * @param {Intl.DateTimeFormatOptions} options
 * @returns {string}
 */
function formatted(date, options) {
  // A date alone parses as its midnight in UTC, so formatting it in a zone
  // behind UTC would give the day before.
  return new Intl.DateTimeFormat("en-US", {
    ...options,
    timeZone: "UTC",
  }).format(Date.parse(date));
}
