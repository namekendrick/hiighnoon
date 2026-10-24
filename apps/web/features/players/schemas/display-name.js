import * as z from "zod";

const VISIBLE_CHARACTER = /[\p{L}\p{N}\p{S}\p{P}]/u;
const LINE_BREAKS_AND_CONTROLS = /[\p{Cc}\p{Zl}\p{Zp}]/u;
const DIRECTION_CONTROLS = /\p{Bidi_Control}/u;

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
      "Remove the hidden characters that change text direction",
    ),
});
