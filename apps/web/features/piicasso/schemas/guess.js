import * as z from "zod";

import { isLetter } from "@/features/piicasso/lib/guessing";

const ONE_LETTER = "Guess one letter, from A to Z.";

export const guessSchema = z
  .string({ error: ONE_LETTER })
  .refine(isLetter, { error: ONE_LETTER });
