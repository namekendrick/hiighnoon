import * as z from "zod";

const MAX_QUESTION_LENGTH = 200;
const LINE_BREAK = /[\n\v\f\r\x85\p{Zl}\p{Zp}]/u;

const question = z
  .string()
  .refine((text) => text.trim() !== "", {
    message: "The question is blank",
    abort: true,
  })
  .refine((text) => text === text.trim(), "The question has spaces around it")
  .refine(
    (text) => !LINE_BREAK.test(text),
    "The question runs over more than one line",
  )
  .refine((text) => [...text].length <= MAX_QUESTION_LENGTH, {
    error: (issue) =>
      `The question is ${[...issue.input].length} characters, over the limit of ${MAX_QUESTION_LENGTH}`,
  });

/** @type {import("./content-types.js").ContentType} */
export const iicebreaker = {
  slug: "iicebreaker",
  fields: z.strictObject({ text: question }),
  table: "IicebreakerQuestion",
};
