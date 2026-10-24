import "server-only";

import { codeIssuedBy } from "@workspace/auth";
import { SIGN_IN_CODE_EXPIRY_MINUTES } from "@workspace/auth/constants";
import { isEmailSuppressed } from "@workspace/database/queries/email-suppressions";
import { sendSignInCodeEmail } from "@workspace/email";

const COULD_NOT_SEND = {
  status: 500,
  message: "We couldn't send a code. Please try again.",
};

// Under `next dev` the code is printed too, and a failed email is only a
// warning, so the seed login works without Resend.
const isDevelopment = process.env.NODE_ENV === "development";

/**
 * @param {string} email
 * @param {() => Promise<unknown>} issueCode
 * @returns {Promise<{ status: 500, message: string } | null>} The refusal the
 *   action returns as-is when the code can't be issued or emailed.
 */
export async function issueAndEmailCode(email, issueCode) {
  let code;
  try {
    code = await codeIssuedBy(issueCode);
  } catch (error) {
    console.error("Sign-in code couldn't be issued", {
      error_message: error?.message,
    });
    return COULD_NOT_SEND;
  }
  if (!code) return null;

  if (isDevelopment) console.info(`Sign-in code for ${email}: ${code}`);

  try {
    if (await isEmailSuppressed(email)) {
      console.warn("Skipped the sign-in code email to a suppressed address");
      return null;
    }
    await sendSignInCodeEmail({
      email,
      code,
      expiresInMinutes: SIGN_IN_CODE_EXPIRY_MINUTES,
    });
    return null;
  } catch (error) {
    if (isDevelopment) {
      console.warn("Sign-in code email failed", {
        error_message: error?.message,
      });
      return null;
    }
    console.error("Sign-in code email failed", {
      error_message: error?.message,
    });
    return COULD_NOT_SEND;
  }
}
