import * as z from "zod";

export const LINE_BREAK = /[\n\v\f\r\x85\p{Zl}\p{Zp}]/u;

/**
 * One line of text: not blank, with no spaces around it, and at most
 * `maxLength` characters. Each problem calls the text by `name`, as in "The
 * question is blank".
 *
 * @param {string} name
 * @param {number} maxLength
 */
export function lineOfText(name, maxLength) {
  return z
    .string()
    .refine((text) => text.trim() !== "", {
      message: `The ${name} is blank`,
      abort: true,
    })
    .refine((text) => text === text.trim(), `The ${name} has spaces around it`)
    .refine(
      (text) => !LINE_BREAK.test(text),
      `The ${name} runs over more than one line`,
    )
    .refine((text) => [...text].length <= maxLength, {
      error: (issue) =>
        `The ${name} is ${[...issue.input].length} characters, over the limit of ${maxLength}`,
    });
}
