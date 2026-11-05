import { useCallback, useState } from "react";

/**
 * @typedef {{ id: number, text: string }} Announcement
 */

// A live region reads out each line as it's added, so it only needs the last
// few.
const ANNOUNCEMENTS_KEPT = 5;

/**
 * The lines a polite live region reads out, and a way to add to them.
 *
 * @returns {{ announcements: Announcement[], announce: (texts: string[]) => void }}
 */
export function useAnnouncements() {
  const [log, setLog] = useState({
    count: 0,
    announcements: /** @type {Announcement[]} */ ([]),
  });

  const announce = useCallback((/** @type {string[]} */ texts) => {
    if (texts.length === 0) return;
    setLog(({ count, announcements }) => ({
      count: count + texts.length,
      announcements: [
        ...announcements,
        ...texts.map((text, index) => ({ id: count + index, text })),
      ].slice(-ANNOUNCEMENTS_KEPT),
    }));
  }, []);

  return { announcements: log.announcements, announce };
}
