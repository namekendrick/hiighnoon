"use server";

import { headers } from "next/headers";

import { auth } from "@workspace/auth";

import { isDisposableEmail } from "@/features/auth/lib/is-disposable-email";
import { sendSignInCodeSchema } from "@/features/auth/schemas/sign-in-code";
import { guardSignIn } from "@/features/auth/server/guard-sign-in";
import { issueAndEmailCode } from "@/features/auth/server/issue-and-email-code";
import { checkCodeSendLimits } from "@/features/auth/server/sign-in-code-limits";
import { invalidFields } from "@/lib/action-response";

/**
 * Emails a code to the address in `values`: a guest whose email no registered
 * player has gets one that adds it to their own row, and anyone else a sign-in
 * code. The reply is the same for both, so it never says whether the email is
 * registered.
 *
 * @param {unknown} values `{ email }` from the sign-in form.
 */
export async function sendSignInCode(values) {
  const validatedFields = sendSignInCodeSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { email } = validatedFields.data;
  if (isDisposableEmail(email))
    return { status: 400, message: "Please use a permanent email address." };

  if (!(await checkCodeSendLimits(email)))
    return {
      status: 429,
      message: "Too many codes requested. Please try again in a few minutes.",
    };

  const { refusal, way } = await guardSignIn(email);
  if (refusal) return refusal;

  const failure = await issueAndEmailCode(email, async () =>
    way === "add-email"
      ? auth.api.requestEmailChangeEmailOTP({
          body: { newEmail: email },
          headers: await headers(),
        })
      : auth.api.sendVerificationOTP({ body: { email, type: "sign-in" } }),
  );
  if (failure) return failure;

  return { status: 200, message: "Code sent", data: { email } };
}
