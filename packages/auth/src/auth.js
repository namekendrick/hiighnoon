import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { anonymous, emailOTP } from "better-auth/plugins";

import { APP_NAME } from "@workspace/config";
import { prisma } from "@workspace/database";

import { resolveAuthBaseURL } from "./base-url.js";
import {
  GUEST_EMAIL_DOMAIN,
  SIGN_IN_CODE_ATTEMPTS,
  SIGN_IN_CODE_EXPIRY_MINUTES,
  SIGN_IN_CODE_LENGTH,
  isGuestEmail,
} from "./constants.js";
import { handOverIssuedCode } from "./issued-codes.js";
import { keyedHash } from "./keyed-hash.js";

export const auth = betterAuth({
  appName: APP_NAME,
  baseURL: resolveAuthBaseURL(),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  // Disabled paths close an endpoint over HTTP but not to server-side calls.
  // Only the proxy makes guests, behind its rate limit, only the hub's merge
  // deletes them, and only the hub's server actions send and check sign-in
  // codes. The verification-link routes are registered whatever the options
  // say, and /verify-email would still verify an email for any link signed
  // with the secret.
  disabledPaths: [
    "/sign-in/anonymous",
    "/delete-anonymous-user",
    "/email-otp/send-verification-otp",
    "/email-otp/check-verification-otp",
    "/email-otp/verify-email",
    "/sign-in/email-otp",
    "/email-otp/request-password-reset",
    "/forget-password/email-otp",
    "/email-otp/reset-password",
    "/email-otp/request-email-change",
    "/email-otp/change-email",
    "/send-verification-email",
    "/verify-email",
    "/change-email",
  ],
  session: {
    // A guest lasts only as long as their session, so an idle guest keeps
    // their player for six months instead of Better Auth's default week.
    expiresIn: 60 * 60 * 24 * 180,
    updateAge: 60 * 60 * 24,
    cookieCache: {
      enabled: true,
      maxAge: 5 * 60,
    },
  },
  user: {
    // `input: false` makes Better Auth's own endpoints refuse to set a field,
    // so only the hub's server code writes it, after its own checks.
    additionalFields: {
      displayName: { type: "string", required: false, input: false },
      timeZone: { type: "string", required: false, input: false },
    },
  },
  databaseHooks: {
    user: {
      update: {
        // A player with a verified email is never a guest. Clearing the flag
        // in the write that verifies the email, not in a write after it, means
        // no failure in between can leave a registered player flagged a guest.
        before: async (data) => {
          if (
            data.emailVerified === true &&
            typeof data.email === "string" &&
            !isGuestEmail(data.email)
          )
            return { data: { isAnonymous: false } };
        },
      },
    },
  },
  account: {
    modelName: "authAccount",
  },
  verification: {
    // Better Auth otherwise deletes every expired code whenever any code is
    // checked, so an expired code would be refused as a wrong one. A code
    // nobody enters then stays, so its identifier, which holds the address,
    // is stored as a keyed hash.
    disableCleanup: true,
    storeIdentifier: {
      hash: async (identifier) =>
        keyedHash("verification-identifier", identifier),
    },
  },
  rateLimit: {
    // Better Auth deletes every row of its rate-limit table older than its
    // longest window, so its counters can't share a table with the hub's.
    modelName: "authRateLimit",
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
  },
  plugins: [
    // First, despite Better Auth's warning to put it last: on a server-side
    // sign-in whose guest is already deleted, anonymous()'s after hook expires
    // the new session's cookies, so Next has to take them before it runs.
    nextCookies(),
    anonymous({
      emailDomainName: GUEST_EMAIL_DOMAIN,
      // The hub's merge deletes a guest, in the transaction that moves their
      // data. This plugin's own delete runs after the new session's cookie is
      // set, and this package can't import the games' merge steps.
      disableDeleteAnonymousUser: true,
    }),
    emailOTP({
      otpLength: SIGN_IN_CODE_LENGTH,
      expiresIn: SIGN_IN_CODE_EXPIRY_MINUTES * 60,
      allowedAttempts: SIGN_IN_CODE_ATTEMPTS,
      storeOTP: "hashed",
      // Only a guest changes their email, and a guest's address is a
      // placeholder no mail reaches, so there's no current address to confirm.
      changeEmail: { enabled: true, verifyCurrentEmail: false },
      sendVerificationOTP: handOverIssuedCode,
    }),
  ],
});
