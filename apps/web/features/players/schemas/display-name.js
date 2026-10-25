import * as z from "zod";

import {
  DIRECTION_CONTROLS,
  DIRECTION_CONTROLS_MESSAGE,
  VISIBLE_CHARACTER,
} from "@/lib/text-rules";

const LINE_BREAKS_AND_CONTROLS = /[\p{Cc}\p{Zl}\p{Zp}]/u;

export const displayNameSchema = z.object({
  displayName: z
    .string()
    .trim()
    .refine(
      (displayName) => VISIBLE_CHARACTER.test(displayName),
      "Enter a display name",
    )
    .refine(
      (displayName) => [...displayName].length <= 30,
      "Keep your display name to 30 characters or fewer",
    )
    .refine(
      (displayName) => !LINE_BREAKS_AND_CONTROLS.test(displayName),
      "Keep your display name on one line, without tabs",
    )
    .refine(
      (displayName) => !DIRECTION_CONTROLS.test(displayName),
      DIRECTION_CONTROLS_MESSAGE,
    ),
});
