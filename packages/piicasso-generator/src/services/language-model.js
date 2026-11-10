import {
  MAX_PHRASE_LENGTH,
  MAX_WORD_LENGTH,
  PHRASE_MARKS,
} from "@workspace/content";
import OpenAI from "openai";
import { zodTextFormat } from "openai/helpers/zod";
import * as z from "zod";

import { TAKES } from "../takes.js";

/** GPT-6.1 Sol, OpenAI's balance of quality and cost. */
export const DEFAULT_LANGUAGE_MODEL = "gpt-6.1-sol";

const PHRASE_INSTRUCTIONS = `You suggest phrases for piicasso, a daily puzzle. Players guess a secret phrase, letter by letter, from three paintings that illustrate it.

Every phrase you suggest must be:
- A familiar English idiom, saying, proverb or everyday expression, which a player would recognise once they've solved it.
- Something a painting can show.
- Two to five words, in sentence case, such as "Break the ice".
- Made only of the letters A to Z, spaces and ${PHRASE_MARKS.join(" ")}, at most ${MAX_PHRASE_LENGTH} characters long, with no word over ${MAX_WORD_LENGTH} characters.
- Fit for a workplace: no people's names, brands, politics, religion, violence or crudeness.

You're told the phrases already in piicasso's schedule, and any you've suggested already. Suggest none of them, even in another case or with other punctuation, and no phrase twice.`;

/**
 * @param {{ count: number, scheduled: string[], suggested: string[] }} request
 * @returns {string}
 */
function describeSuggestionRequest({ count, scheduled, suggested }) {
  /** @param {string[]} phrases */
  const listOf = (phrases) =>
    phrases.map((phrase) => `- ${phrase}`).join("\n") || "None";
  return [
    `Suggest ${count} ${count === 1 ? "phrase" : "phrases"}.`,
    `Already in piicasso's schedule:\n${listOf(scheduled)}`,
    `Suggested already:\n${listOf(suggested)}`,
  ].join("\n\n");
}

/**
 * @param {string} text
 * @returns {string}
 */
function capitalized(text) {
  return `${text.charAt(0).toUpperCase()}${text.slice(1)}`;
}

const IMAGE_PROMPT_INSTRUCTIONS = `You write image prompts for piicasso, a daily puzzle. Players guess a secret phrase, letter by letter, from three paintings that illustrate it.

You're given the phrase, and an artist, a style and a take on the phrase for each painting to write for: a puzzle's three, or one of them being made again. Write one image prompt for each painting, in the order given: the scene it shows, in two to four sentences, composed as its artist would compose it in that style.

Each take is a different way into the phrase:
${Object.values(TAKES)
  .map(({ wording, shows }) => `- ${capitalized(wording)}: show ${shows}`)
  .join("\n")}

Above all, each scene must capture the phrase, so that a player who studies the three paintings can find it. Scenes written together must differ from one another.

A scene holds no writing of any kind: no letters, words, numbers or numerals, signs, labels, captions or signatures, not even on a clock face, a book or a sign. Describe only what the painting shows. The painter is told the artist, the style and the shape of the painting separately.`;

const WRITING_CHECK_INSTRUCTIONS = `You check paintings for piicasso, a daily puzzle. Players guess a secret phrase, letter by letter, from three paintings that illustrate it, so a painting must hold no writing that could give the phrase away.

List every piece of writing in the painting: letters, words, numbers or numerals, and signatures or monograms. Count writing however small, faint, partial or illegible it is, made-up lettering included, wherever it appears, such as on a sign, a book, a clock face or in a corner. Describe each piece in a few words, saying where it is. A shape that only happens to look like a letter, such as a branch or a crack, isn't writing.

Give an empty list when the painting holds no writing.`;

/**
 * @param {string} phrase
 * @param {import("../artists.js").PaintingPlan[]} paintings
 * @returns {string}
 */
function describeImagePromptRequest(phrase, paintings) {
  const lines = paintings.map(
    ({ artist, style, take }, index) =>
      `Painting ${index + 1}: ${artist}, ${style}, taking the phrase ${TAKES[take].wording}.`,
  );
  return [`The phrase: "${phrase}"`, ...lines].join("\n");
}

/**
 * The reply's parsed output. The SDK leaves it `null`, rather than throwing,
 * for a refusal or a reply cut short, so each is turned into an error that
 * says which.
 *
 * @template T
 * @param {import("openai/resources/responses/responses").ParsedResponse<T>} response
 * @returns {T}
 */
function parsedOutput(response) {
  if (response.output_parsed !== null) return response.output_parsed;

  for (const item of response.output) {
    if (item.type !== "message") continue;
    for (const content of item.content) {
      if (content.type === "refusal") {
        throw new Error(`The language model refused: ${content.refusal}`);
      }
    }
  }
  if (response.status === "incomplete") {
    throw new Error(
      `The language model's reply was cut short: ${response.incomplete_details?.reason ?? "no reason given"}`,
    );
  }
  throw new Error("The language model's reply held no output");
}

/**
 * Every reply is structured output with a schema, and one that doesn't fit it
 * throws.
 *
 * @param {{ apiKey: string, model?: string }} options
 * @returns {import("./index.js").LanguageModel}
 */
export function createLanguageModel({
  apiKey,
  model = DEFAULT_LANGUAGE_MODEL,
}) {
  const client = new OpenAI({ apiKey });

  return {
    async suggestPhrases(request) {
      const reply = z.object({
        phrases: z.array(z.string()).length(request.count),
      });
      const response = await client.responses.parse({
        model,
        instructions: PHRASE_INSTRUCTIONS,
        input: describeSuggestionRequest(request),
        text: { format: zodTextFormat(reply, "suggested_phrases") },
      });
      return parsedOutput(response).phrases;
    },
    async writeImagePrompts({ phrase, paintings }) {
      const reply = z.object({
        imagePrompts: z.array(z.string()).length(paintings.length),
      });
      const response = await client.responses.parse({
        model,
        instructions: IMAGE_PROMPT_INSTRUCTIONS,
        input: describeImagePromptRequest(phrase, paintings),
        text: { format: zodTextFormat(reply, "image_prompts") },
      });
      return parsedOutput(response).imagePrompts;
    },

    async findWriting(image) {
      const reply = z.object({ writing: z.array(z.string()) });
      const data = Buffer.from(image.data).toString("base64");
      const response = await client.responses.parse({
        model,
        instructions: WRITING_CHECK_INSTRUCTIONS,
        input: [
          {
            role: "user",
            content: [
              {
                type: "input_image",
                image_url: `data:image/${image.format};base64,${data}`,
                // Lower detail can miss writing as small as a signature.
                detail: "high",
              },
            ],
          },
        ],
        text: { format: zodTextFormat(reply, "writing") },
      });
      return parsedOutput(response).writing;
    },
  };
}
