import OpenAI from "openai";

/** GPT Image 2.6 Sunburst, the GPT Image variant for detail. */
export const DEFAULT_IMAGE_MODEL = "gpt-image-2.6-sunburst";

export const DEFAULT_IMAGE_QUALITY = "high";

const SIZE = "1024x1024";
const FORMAT = "webp";

/**
 * @param {{ apiKey: string, model?: string, quality?: string }} options
 * @returns {import("./index.js").Painter}
 */
export function createPainter({
  apiKey,
  model = DEFAULT_IMAGE_MODEL,
  quality = DEFAULT_IMAGE_QUALITY,
}) {
  const client = new OpenAI({ apiKey });

  return {
    async paint(imagePrompt) {
      const response = await client.images.generate({
        model,
        prompt: imagePrompt,
        size: SIZE,
        quality,
        output_format: FORMAT,
      });
      const image = response.data?.[0]?.b64_json;
      if (!image) throw new Error("The image model's reply held no image");
      return { data: Buffer.from(image, "base64"), format: FORMAT };
    },
  };
}
