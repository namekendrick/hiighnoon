import { AsyncLocalStorage } from "node:async_hooks";

// Better Auth swallows any failure of the email OTP plugin's
// `sendVerificationOTP`, so the hub's callback emails nothing: it hands each
// code back to the `codeIssuedBy` call that asked for one, whose caller emails
// the code and hears when that fails.
const issuedCodes = new AsyncLocalStorage();

/**
 * @param {() => Promise<unknown>} issueCode
 * @returns {Promise<string | null>} `null` when Better Auth chose to send no
 *   code.
 */
export async function codeIssuedBy(issueCode) {
  const issued = { code: null };
  await issuedCodes.run(issued, issueCode);
  return issued.code;
}

/**
 * The email OTP plugin's `sendVerificationOTP`. It is synchronous, so a call
 * outside `codeIssuedBy` fails the `auth.api` call itself: Better Auth only
 * logs a rejected async callback, and the code would go unsent without the
 * caller knowing.
 *
 * @param {{ otp: string }} data
 */
export function handOverIssuedCode({ otp }) {
  const issued = issuedCodes.getStore();
  if (!issued) throw new Error("Issue sign-in codes through codeIssuedBy");
  issued.code = otp;
}
