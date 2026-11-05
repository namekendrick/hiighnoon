import { expect } from "@playwright/test";

import {
  joinRoom,
  saveAnswer,
  startRoom,
  test,
  uniqueAnswer,
} from "./fixtures";

/**
 * @typedef {import("@playwright/test").Locator} Locator
 */

test.skip(!process.env.ABLY_API_KEY, "Needs live updates: set ABLY_API_KEY.");

test("a player who follows the host's reveal sees each of its steps", async ({
  newPlayer,
}) => {
  const ada = await newPlayer();
  const grace = await newPlayer();

  await startRoom(ada, "Ada Lovelace");
  await joinRoom(grace, ada.url(), "Grace Hopper");
  // Grace's screen marks Ada as here only once both of them follow the room
  // live, which the invitation to follow Ada's reveal waits for.
  await expect(
    grace.getByRole("listitem").filter({ hasText: "Ada Lovelace" }),
  ).toContainText("here now");

  const answers = new Map([
    ["Ada Lovelace", uniqueAnswer("Ride the Trans Siberian Railway")],
    ["Grace Hopper", uniqueAnswer("Learn to sail around Cape Horn")],
  ]);
  await saveAnswer(ada, answers.get("Ada Lovelace"));
  await saveAnswer(grace, answers.get("Grace Hopper"));

  // Ada started the room, so she hosts its reveal.
  await ada.getByRole("button", { name: "Start a reveal" }).click();
  const adasReveal = ada.getByRole("region", { name: "The reveal" });
  const firstAuthor = await authorShownIn(adasReveal, answers);

  const gracesReveal = grace.getByRole("region", { name: "The reveal" });
  const follow = grace.getByRole("button", { name: "Follow" });
  await expect(follow).toHaveAccessibleDescription(
    "Ada Lovelace is running a reveal",
  );
  await expect(
    grace.getByRole("region", { name: "Your answer" }),
  ).toContainText(answers.get("Grace Hopper"));
  await expect(gracesReveal).toBeHidden();

  await follow.click();
  await expect(gracesReveal).toContainText(answers.get(firstAuthor));
  await expect(gracesReveal).toContainText("Who wrote it?");

  await ada.getByRole("button", { name: "Reveal who wrote it" }).click();
  await expect(gracesReveal).toContainText(firstAuthor);

  const secondAuthor = [...answers.keys()].find((name) => name !== firstAuthor);
  await ada.getByRole("button", { name: "Next answer" }).click();
  await expect(gracesReveal).toContainText(answers.get(secondAuthor));

  await ada.getByRole("button", { name: "Reveal who wrote it" }).click();
  await expect(gracesReveal).toContainText(secondAuthor);

  await ada.getByRole("button", { name: "Next answer" }).click();
  await expect(gracesReveal).toContainText("You've seen all the answers!");
});

/**
 * Whose answer `reveal` shows, once it shows one of `answers`.
 *
 * @param {Locator} reveal
 * @param {Map<string, string>} answers Each player's answer, by their display
 *   name.
 * @returns {Promise<string>} The display name of the answer's author.
 */
async function authorShownIn(reveal, answers) {
  await expect(reveal).toContainText(
    new RegExp([...answers.values()].join("|")),
  );
  const text = await reveal.textContent();
  return [...answers.keys()].find((name) => text.includes(answers.get(name)));
}
