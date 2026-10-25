/**
 * @typedef {import("@/features/iicebreaker/lib/room-for-viewer").ViewedRoom} ViewedRoom
 * @typedef {"closed" | "in" | "full" | "joinable"} RoomStage
 */

/**
 * Where the viewer stands in the room, which decides what its page offers them.
 *
 * @param {Pick<ViewedRoom, "isOpen" | "viewerIsIn" | "isFull">} room
 * @returns {RoomStage}
 */
export function roomStage({ isOpen, viewerIsIn, isFull }) {
  if (!isOpen) return "closed";
  if (viewerIsIn) return "in";
  return isFull ? "full" : "joinable";
}
