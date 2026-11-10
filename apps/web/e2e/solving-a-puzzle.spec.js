import { expect } from "@playwright/test";

import { entryDateFor } from "@workspace/content";
import { readSchedulesFromDisk } from "@workspace/content/disk";

import { puzzleNumberOf } from "@/features/piicasso/lib/puzzle-number";
import { calendarDateIn } from "@/features/players/lib/local-date";

import { test } from "./fixtures";

/**
 * @typedef {import("@playwright/test").Page} Page
 * @typedef {import("@playwright/test").Locator} Locator
 * @typedef {{ url: string, kind: "page" | "data" | "reply", text: string }} Received
 * @typedef {{ artist: string, style: string }} Painting
 */

// Fixed, so the test knows which puzzle is today's. For half of each day
// Auckland is a date ahead of UTC, where a new guest's first render reckons,
// so the page also has to move to the player's own date.
const TIME_ZONE = "Pacific/Auckland";

const ALPHABET = [..."ABCDEFGHIJKLMNOPQRSTUVWXYZ"];

test.use({
  timezoneId: TIME_ZONE,
  permissions: ["clipboard-read", "clipboard-write"],
});

test("a player solves a puzzle", async ({ newPlayer, baseURL }) => {
  const { phrase, paintings, number } = await todaysPuzzle(TIME_ZONE);
  const letters = lettersOf(phrase);
  const strike = ALPHABET.find((letter) => !letters.includes(letter));
  const player = await newPlayer();
  const received = await dataReceived(player, baseURL);

  await player.goto("/piicasso");
  await closeHowToPlay(player);
  await expect(
    player.getByRole("heading", { name: `Puzzle #${number}` }),
  ).toBeVisible();

  await guessByTapping(player, strike);
  await expect(
    player.getByRole("button", { name: `${strike}, strike` }),
  ).toBeVisible();
  for (const letter of letters.slice(0, -1)) {
    await guessByTyping(player, letter);
    await expect(
      player.getByRole("button", { name: `${letter}, found` }),
    ).toBeVisible();
  }

  const responses = await received.end();
  // Without the page and a reply to each guess, the check below would also
  // pass on a capture that missed them.
  expect(responses.filter(({ kind }) => kind === "page")).not.toHaveLength(0);
  expect(
    responses.filter(({ kind }) => kind === "reply").length,
  ).toBeGreaterThanOrEqual(letters.length);
  expect(
    responses
      .filter(({ text }) => formsOf(phrase).some((form) => text.includes(form)))
      .map(({ url, kind }) => `${kind} ${url}`),
  ).toEqual([]);

  await guessByTyping(player, letters.at(-1));
  const finish = await expectFinishPanel(player, phrase, paintings);

  await finish.getByRole("button", { name: "Copy result" }).click();
  await expect(finish.getByRole("button", { name: "Copied" })).toBeVisible();
  expect(await player.evaluate(() => navigator.clipboard.readText())).toBe(
    `piicasso #${number} · solved with 1 strike\n${new URL(baseURL).origin}`,
  );

  await finish.getByRole("button", { name: "Close" }).click();
  await expect(finish).toBeHidden();
  await player.getByRole("button", { name: "See result" }).click();
  await expect(finish).toBeVisible();

  await player.reload();
  await expectFinishPanel(player, phrase, paintings);
});

/**
 * Closes "How to play", which opens by itself on a new player's first puzzle.
 *
 * @param {Page} page
 */
async function closeHowToPlay(page) {
  const howToPlay = page.getByRole("dialog", { name: "How to play" });
  await expect(howToPlay).toBeVisible();
  await howToPlay.getByRole("button", { name: "Close" }).click();
  // The page ignores typed keys while a dialog is in it.
  await expect(howToPlay).toBeHidden();
}

/**
 * Checks that `page` shows the finish panel of a puzzle solved with 1 strike,
 * open by itself: the phrase, the result, and each painting's artist and
 * style, in order.
 *
 * @param {Page} page
 * @param {string} phrase
 * @param {Painting[]} paintings
 * @returns {Promise<Locator>} The panel.
 */
async function expectFinishPanel(page, phrase, paintings) {
  const finish = page.getByRole("dialog", { name: phrase, exact: true });
  await expect(
    finish.getByRole("heading", { name: phrase, exact: true }),
  ).toBeVisible();
  await expect(
    finish.getByText("Solved with 1 strike", { exact: true }),
  ).toBeVisible();

  const credits = finish.getByRole("listitem");
  await expect(credits).toHaveCount(paintings.length);
  for (const [index, { artist, style }] of paintings.entries()) {
    await expect(credits.nth(index)).toContainText(style);
    await expect(credits.nth(index)).toContainText(artist);
  }
  return finish;
}

/**
 * Today's phrase, paintings and puzzle number in `timeZone`, read from
 * piicasso's schedule files, as the content load puts them in the database.
 *
 * @param {string} timeZone
 * @returns {Promise<{ phrase: string, paintings: Painting[], number: number }>}
 */
async function todaysPuzzle(timeZone) {
  const { schedules } = await readSchedulesFromDisk();
  const { entries } = schedules.find(
    ({ contentType }) => contentType.slug === "piicasso",
  );
  const date = entryDateFor(
    calendarDateIn(timeZone, new Date()),
    entries.map((entry) => entry.date),
  );
  const { fields } = entries.find((entry) => entry.date === date);

  return {
    phrase: /** @type {string} */ (fields.phrase),
    paintings: /** @type {Painting[]} */ (fields.paintings),
    number: puzzleNumberOf(date),
  };
}

/**
 * @param {string} phrase
 * @returns {string[]} Its letters, each once, in uppercase, in the order they
 *   first appear.
 */
function lettersOf(phrase) {
  return [
    ...new Set(
      [...phrase.toUpperCase()].filter((each) => ALPHABET.includes(each)),
    ),
  ];
}

/**
 * The phrase as each response could carry it: as written, in HTML text,
 * where React escapes an apostrophe and an ampersand, and in the page's data
 * within the HTML, where Next escapes an ampersand.
 *
 * @param {string} phrase
 * @returns {string[]}
 */
function formsOf(phrase) {
  return [
    phrase,
    phrase.replaceAll("&", "&amp;").replaceAll("'", "&#x27;"),
    phrase.replaceAll("&", "\\u0026"),
  ];
}

/**
 * Taps `letter` on the on-screen keyboard, then Guess.
 *
 * @param {Page} page
 * @param {string} letter
 */
async function guessByTapping(page, letter) {
  await page.getByRole("button", { name: letter, exact: true }).click();
  await page.getByRole("button", { name: `Guess ${letter}` }).click();
}

/**
 * Types `letter`, which the on-screen keyboard then shows as picked, and
 * presses Enter.
 *
 * @param {Page} page
 * @param {string} letter
 */
async function guessByTyping(page, letter) {
  await page.keyboard.press(letter.toLowerCase());
  await expect(
    page.getByRole("button", { name: `${letter}, picked` }),
  ).toBeVisible();
  await page.keyboard.press("Enter");
}

/**
 * Every response from now on that can carry what the app knows, until
 * `end()` gives them: each page loaded, the data of each page the router
 * fetches, and each server action's reply. The browser often keeps no copy
 * of the data and the replies, which the page reads as streams, so those pass
 * through the test, which reads each one before handing it on.
 *
 * @param {Page} page
 * @param {string} baseURL The app's.
 * @returns {Promise<{ end: () => Promise<Received[]> }>}
 */
async function dataReceived(page, baseURL) {
  /** @type {Promise<Received>[]} */
  const responses = [];
  /** @param {import("@playwright/test").Response} response */
  const readPage = (response) => {
    const isRedirect = response.status() >= 300 && response.status() < 400;
    if (response.request().resourceType() !== "document" || isRedirect) return;

    // Read at once, because the browser drops a page's body once it
    // navigates away.
    responses.push(
      response
        .text()
        .then((text) => ({ url: response.url(), kind: "page", text })),
    );
  };
  page.on("response", readPage);
  await page.route(`${baseURL}/**`, async (route) => {
    const request = route.request();
    const headers = request.headers();
    const kind = headers["next-action"] ? "reply" : headers.rsc ? "data" : null;
    if (!kind) return route.continue();

    const response = await route.fetch();
    const body = await response.body();
    responses.push(
      Promise.resolve({ url: request.url(), kind, text: body.toString() }),
    );
    await route.fulfill({ response, body });
  });

  return {
    end: async () => {
      page.off("response", readPage);
      await page.unrouteAll({ behavior: "wait" });
      return Promise.all(responses);
    },
  };
}
