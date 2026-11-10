import * as z from "zod";

import { lineOfText } from "./line-of-text.js";

const MAX_QUESTION_LENGTH = 200;

/** @type {import("./content-types.js").ContentType} */
export const iicebreaker = {
  slug: "iicebreaker",
  fields: z.strictObject({
    text: lineOfText("question", MAX_QUESTION_LENGTH),
  }),
  table: "IicebreakerQuestion",
};
