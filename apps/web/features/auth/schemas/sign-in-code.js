import * as z from "zod";

import { SIGN_IN_CODE_LENGTH, isGuestEmail } from "@workspace/auth/constants";

const INVALID_EMAIL = "Please enter a valid email address";
const INVALID_CODE = `Enter the ${SIGN_IN_CODE_LENGTH}-digit code from your email`;

export const emailSchema = z
  .string()
  .trim()
  .toLowerCase()
  .pipe(z.email(INVALID_EMAIL))
  .refine((email) => !isGuestEmail(email), INVALID_EMAIL);

export const codeSchema = z
  .string()
  .transform((code) => code.replace(/\s/g, ""))
  .pipe(
    z
      .string()
      .length(SIGN_IN_CODE_LENGTH, INVALID_CODE)
      .regex(/^\d+$/, INVALID_CODE),
  );

export const sendSignInCodeSchema = z.object({ email: emailSchema });

export const signInWithCodeSchema = z.object({
  email: emailSchema,
  code: codeSchema,
  callbackUrl: z.unknown(),
});
