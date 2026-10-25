import * as z from "zod";

import { charactersOf } from "@/features/iicebreaker/lib/characters";
import {
  DIRECTION_CONTROLS,
  DIRECTION_CONTROLS_MESSAGE,
  VISIBLE_CHARACTER,
} from "@/lib/text-rules";

export const MAX_ANSWER_LENGTH = 280;

// One character can carry any number of marks, so code points are bounded too,
// at 16 for each character an answer may have. The longest emoji, such as a
// kiss between two people with their skin tones, are 10 code points.
const MAX_ANSWER_CODE_POINTS = MAX_ANSWER_LENGTH * 16;

const CONTROLS_BUT_LINE_FEED = /(?!\n)\p{Cc}/u;

export const answerSchema = z.object({
  answer: z
    .string()
    .trim()
    .refine((answer) => VISIBLE_CHARACTER.test(answer), "Enter an answer")
    .refine(
      (answer) =>
        charactersOf(answer).length <= MAX_ANSWER_LENGTH &&
        [...answer].length <= MAX_ANSWER_CODE_POINTS,
      `Keep your answer to ${MAX_ANSWER_LENGTH} characters or fewer`,
    )
    .refine(
      (answer) => !CONTROLS_BUT_LINE_FEED.test(answer),
      "Remove the tabs and other hidden characters from your answer",
    )
    .refine(
      (answer) => !DIRECTION_CONTROLS.test(answer),
      DIRECTION_CONTROLS_MESSAGE,
    ),
});
