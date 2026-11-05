/**
 * What the viewer calls `author`'s answer: "your answer", or "<name>'s
 * answer".
 *
 * @param {Pick<import("@/features/iicebreaker/lib/room-for-viewer").RoomPlayer, "displayName" | "isViewer">} author
 * @param {{ startsSentence?: boolean }} [options]
 * @returns {string}
 */
export function answerLabel(
  { displayName, isViewer },
  { startsSentence = false } = {},
) {
  if (!isViewer) return `${displayName}'s answer`;
  return startsSentence ? "Your answer" : "your answer";
}
