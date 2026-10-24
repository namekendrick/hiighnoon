"use server";

import { isAPIError } from "better-auth/api";
import { headers } from "next/headers";

import { auth } from "@workspace/auth";

import { returnPath } from "@/features/auth/lib/return-path";
import { signInWithCodeSchema } from "@/features/auth/schemas/sign-in-code";
import { guardSignIn } from "@/features/auth/server/guard-sign-in";
import { checkCodeEntryLimit } from "@/features/auth/server/sign-in-code-limits";
import { refreshCurrentPlayer } from "@/features/players/server/current-player";
import { mergeGuestInDatabase } from "@/features/players/server/merge-guest-in-database";
import { invalidFields } from "@/lib/action-response";

const CODE_REFUSALS = {
  INVALID_OTP: { status: 400, message: "That code is incorrect." },
  OTP_EXPIRED: {
    status: 400,
    message: "That code has expired. Please request a new one.",
  },
  TOO_MANY_ATTEMPTS: {
    status: 403,
    message: "Too many attempts. Please request a new code.",
  },
};

/**
 * Signs this browser in with the code emailed to the address in `values`, the
 * way `signInWay` picks, and returns the page to load next.
 *
 * @param {unknown} values `{ email, code, callbackUrl }` from the sign-in form.
 */
export async function signInWithCode(values) {
  const validatedFields = signInWithCodeSchema.safeParse(values);
  if (!validatedFields.success) return invalidFields(validatedFields.error);

  const { email, code, callbackUrl } = validatedFields.data;
  if (!(await checkCodeEntryLimit(email)))
    return {
      status: 429,
      message: "Too many attempts. Please try again in a few minutes.",
    };

  const { refusal, way, player, registeredPlayer } = await guardSignIn(email);
  if (refusal) return refusal;

  try {
    if (way === "add-email") {
      await auth.api.changeEmailEmailOTP({
        body: { newEmail: email, otp: code },
        headers: await headers(),
      });
      // Better Auth reissues the cookie cache from the row as it was before
      // the write, still flagged a guest, so reissue it from the database.
      await refreshCurrentPlayer();
    } else if (way === "merge") {
      // Better Auth can't join the merge's transaction, so the code is checked
      // first without using it up: a wrong code merges nothing, and a failed
      // merge leaves the code for another try.
      await auth.api.checkVerificationOTP({
        body: { email, type: "sign-in", otp: code },
      });
      const failure = await mergeGuestInDatabase({
        guestId: player.id,
        playerId: registeredPlayer.id,
      });
      if (failure) return failure;

      // The guest's cookie names a session the merge deleted. Finding no row
      // behind it after the sign-in, the anonymous plugin can expire the new
      // session's cookies.
      const signInHeaders = new Headers(await headers());
      signInHeaders.delete("cookie");
      await auth.api.signInEmailOTP({
        body: { email, otp: code },
        headers: signInHeaders,
      });
    } else {
      await auth.api.signInEmailOTP({
        body: { email, otp: code },
        headers: await headers(),
      });
    }
  } catch (error) {
    const codeRefusal = isAPIError(error) && CODE_REFUSALS[error.body?.code];
    if (codeRefusal) return codeRefusal;

    console.error("Sign-in with a code failed", {
      sign_in_way: way,
      error_message: error?.message,
      status_code: error?.statusCode,
    });
    return { status: 500, message: "Something went wrong." };
  }

  return {
    status: 200,
    message: "Signed in",
    data: { redirectTo: returnPath(callbackUrl) },
  };
}
