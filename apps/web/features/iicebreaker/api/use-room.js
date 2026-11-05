import { useCallback, useMemo, useSyncExternalStore } from "react";

import { useQuery } from "@workspace/react-query";

import { isOpenAt } from "@/features/iicebreaker/lib/room-for-viewer";
import { readRoom } from "@/features/iicebreaker/server/read-room";

/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 */

// A timer can fire late after the computer sleeps, so a room waiting to close
// reads the clock again at least this often.
const LONGEST_WAIT_MS = 60_000;

/**
 * @param {string} code
 */
export const roomQueryKey = (code) => ["iicebreaker", "room", code];

/**
 * The room as the current player sees it, which closes at its closing moment by
 * the browser's clock, taking its reveal with it. The server's refusals still
 * decide when the clocks disagree.
 *
 * @param {ViewedRoom} renderedRoom As the page rendered it.
 * @returns {ViewedRoom}
 */
export const useRoom = (renderedRoom) => {
  const { data: room } = useQuery({
    queryKey: roomQueryKey(renderedRoom.code),
    queryFn: async () => {
      const response = await readRoom(renderedRoom.code);

      if (response.status !== 200) throw new Error(response.message);

      return response.data.room;
    },
    initialData: renderedRoom,
  });
  const hasClosed = useHasClosed(room);

  return useMemo(
    () =>
      room.isOpen && hasClosed
        ? { ...room, isOpen: false, reveal: null }
        : room,
    [room, hasClosed],
  );
};

/**
 * Whether `room` has closed by the browser's clock. It's false on the server
 * and while hydrating, so the first render matches the server's.
 *
 * @param {ViewedRoom} room
 * @returns {boolean}
 */
function useHasClosed(room) {
  const closingTime = room.closesAt.getTime();

  const subscribe = useCallback(
    (/** @type {() => void} */ onChange) => {
      /** @type {ReturnType<typeof setTimeout> | undefined} */
      let timer;
      const waitForClosing = () => {
        const remaining = closingTime - Date.now();
        if (remaining <= 0) onChange();
        else
          timer = setTimeout(
            waitForClosing,
            Math.min(remaining, LONGEST_WAIT_MS),
          );
      };
      waitForClosing();
      // A hidden tab's timers are held back, so the clock is read again as
      // soon as the tab is back in view.
      document.addEventListener("visibilitychange", onChange);

      return () => {
        clearTimeout(timer);
        document.removeEventListener("visibilitychange", onChange);
      };
    },
    [closingTime],
  );

  return useSyncExternalStore(
    subscribe,
    () => !isOpenAt(room, new Date()),
    () => false,
  );
}
