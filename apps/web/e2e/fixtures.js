import { test as base, expect } from "@playwright/test";

/**
 * @typedef {import("@playwright/test").Browser} Browser
 * @typedef {import("@playwright/test").BrowserContext} BrowserContext
 * @typedef {import("@playwright/test").Page} Page
 */

export const test = base.extend({
  /**
   * `newPlayer()` opens a page in a browser context of its own, so each player
   * arrives as a new guest.
   *
   * @param {{ browser: Browser }} fixtures
   * @param {(newPlayer: () => Promise<Page>) => Promise<void>} provide
   */
  newPlayer: async ({ browser }, provide) => {
    /** @type {BrowserContext[]} */
    const contexts = [];
    await provide(async () => {
      const context = await browser.newContext();
      contexts.push(context);
      return context.newPage();
    });
    await Promise.all(contexts.map((context) => context.close()));
  },
});

/**
 * Starts a room from /iicebreaker as a player who has no display name yet.
 *
 * @param {Page} page
 * @param {string} displayName
 */
export async function startRoom(page, displayName) {
  await page.goto("/iicebreaker");
  await page.getByRole("button", { name: "Start a room" }).click();
  await pickDisplayName(page, displayName);
  await expect(
    page.getByRole("textbox", { name: "Your answer" }),
  ).toBeVisible();
}

/**
 * Opens a room's link as a player who has no display name yet, which joins it.
 *
 * @param {Page} page
 * @param {string} roomUrl
 * @param {string} displayName
 */
export async function joinRoom(page, roomUrl, displayName) {
  await page.goto(roomUrl);
  await pickDisplayName(page, displayName);
  await expect(
    page.getByRole("textbox", { name: "Your answer" }),
  ).toBeVisible();
}

/**
 * @param {Page} page
 * @param {string} displayName
 */
async function pickDisplayName(page, displayName) {
  const prompt = page.getByRole("dialog", { name: "Pick a display name" });
  await prompt.getByRole("textbox", { name: "Display name" }).fill(displayName);
  await prompt.getByRole("button", { name: "Save display name" }).click();
}

/**
 * @param {Page} page
 * @param {string} answer
 */
export async function saveAnswer(page, answer) {
  await page.getByRole("textbox", { name: "Your answer" }).fill(answer);
  await page.getByRole("button", { name: "Send" }).click();
  await expect(page.getByRole("button", { name: "Edit" })).toBeVisible();
}

/**
 * `text` with a UUID added, so it's this run's alone. JSON escapes none of its
 * characters, so a frame that carried it would show it whole.
 *
 * @param {string} text Plain letters and spaces.
 * @returns {string}
 */
export function uniqueAnswer(text) {
  return `${text} ${crypto.randomUUID()}`;
}
