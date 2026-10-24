import { useCurrentMinute } from "@workspace/ui/hooks/use-current-minute";
import { localHourAt } from "@workspace/ui/lib/local-hour";

/**
 * The browser's local hour, refreshed as each minute turns. It's null on the
 * server and while hydrating, so the first render matches the server's, and
 * null while `enabled` is false.
 *
 * @param {boolean} [enabled]
 * @returns {import("@workspace/ui/lib/local-hour").LocalHour | null}
 */
export function useLocalHour(enabled = true) {
  const now = useCurrentMinute(enabled);

  return now === null ? null : localHourAt(now);
}
