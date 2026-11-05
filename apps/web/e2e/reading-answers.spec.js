import { expect } from "@playwright/test";

import {
  joinRoom,
  saveAnswer,
  startRoom,
  test,
  uniqueAnswer,
} from "./fixtures";

/**
 * @typedef {import("@playwright/test").Page} Page
 */

// Ably's hosts and their fallbacks. In development, Next's own WebSocket is
// open on the page too.
const ABLY_HOST = /\.(ably\.net|ably-realtime\.com|ably\.io)$/;

test.skip(!process.env.ABLY_API_KEY, "Needs live updates: set ABLY_API_KEY.");

test("a player reads another's answer as it's given, and as it's edited", async ({
  newPlayer,
}) => {
  const ada = await newPlayer();
  const grace = await newPlayer();
  const framesAdaReceived = liveFramesReceived(ada);

  await startRoom(ada, "Ada Lovelace");
  await joinRoom(grace, ada.url(), "Grace Hopper");

  const graceForAda = ada
    .getByRole("listitem")
    .filter({ hasText: "Grace Hopper" });
  // Ada's screen says who's here only once it follows the room live, so
  // Grace's answer can't land before Ada's connection does.
  await expect(graceForAda).toContainText("here now");

  const answer = uniqueAnswer("Walk the Camino de Santiago");
  await saveAnswer(grace, answer);

  await expect(graceForAda).toContainText("Answered");
  await ada.getByRole("button", { name: "Read Grace Hopper's answer" }).click();
  const openAnswer = ada.getByRole("region", { name: "Grace Hopper's answer" });
  await expect(openAnswer).toContainText(answer);

  const editedAnswer = uniqueAnswer("See the northern lights in Tromso");
  await grace.getByRole("button", { name: "Edit" }).click();
  await saveAnswer(grace, editedAnswer);

  await expect(openAnswer).toContainText(editedAnswer);
  await expect(openAnswer).not.toContainText(answer);

  // Without the events, the check below would also pass on a connection that
  // carried nothing.
  const events = framesAdaReceived.flatMap(
    (frame) => JSON.parse(frame).messages ?? [],
  );
  expect(events.filter(({ name }) => name === "answered")).toHaveLength(2);
  expect(
    framesAdaReceived.filter(
      (frame) => frame.includes(answer) || frame.includes(editedAnswer),
    ),
  ).toEqual([]);
});

/**
 * Every frame `page` receives over Ably from now on, as text.
 *
 * @param {Page} page
 * @returns {string[]}
 */
function liveFramesReceived(page) {
  /** @type {string[]} */
  const frames = [];
  page.on("websocket", (socket) => {
    if (!ABLY_HOST.test(new URL(socket.url()).hostname)) return;
    socket.on("framereceived", ({ payload }) => frames.push(String(payload)));
  });
  return frames;
}
