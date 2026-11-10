/**
 * @param {string} imagePrompt As the language model wrote it.
 * @param {import("./artists.js").PaintingPlan} plan
 * @returns {string} The image prompt, asking for what every painting needs
 *   whatever the language model wrote.
 */
function withRequirements(imagePrompt, { artist, style }) {
  return [
    `A square painting in the style of ${artist} (${style}).`,
    imagePrompt,
    "It shows no writing of any kind: no letters, words, numbers, signs, captions or signature.",
  ].join("\n\n");
}

/**
 * A puzzle's image prompts, one for each painting, which the language model
 * writes together so that the paintings show different scenes.
 *
 * @param {import("./services/index.js").LanguageModel} languageModel
 * @param {string} phrase
 * @param {import("./artists.js").PaintingPlan[]} plans
 * @returns {Promise<string[]>}
 */
export async function writeImagePrompts(languageModel, phrase, plans) {
  const written = await languageModel.writeImagePrompts({
    phrase,
    paintings: plans,
  });
  return plans.map((plan, index) => withRequirements(written[index], plan));
}
