import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { anonymous, twoFactor } from "better-auth/plugins";

import { APP_NAME } from "@workspace/config";
import { prisma } from "@workspace/database";
import { sendOTPEmail, sendVerificationEmail } from "@workspace/email";

import { resolveAuthBaseURL } from "./base-url.js";

async function isEmailSuppressed(email) {
  const hit = await prisma.emailSuppression.findUnique({
    where: { email: email.toLowerCase() },
    select: { email: true },
  });
  return Boolean(hit);
}

export const auth = betterAuth({
  appName: APP_NAME,
  baseURL: resolveAuthBaseURL(),
  database: prismaAdapter(prisma, {
    provider: "postgresql",
  }),
  // Only the proxy makes guests, behind its rate limit. Disabled paths close
  // the endpoint over HTTP but not to the proxy's server-side call.
  disabledPaths: ["/sign-in/anonymous"],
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
  emailAndPassword: {
    enabled: true,
    autoSignIn: false,
    requireEmailVerification: true,
  },
  emailVerification: {
    sendVerificationEmail: async ({ user, url }) => {
      if (await isEmailSuppressed(user.email)) {
        console.warn("Skipped verification email to suppressed address", {
          user_id: user.id,
        });
        return;
      }
      await sendVerificationEmail({ email: user.email, url });
    },
    sendOnSignUp: true,
    autoSignInAfterVerification: true,
  },
  user: {
    changeEmail: {
      enabled: true,
    },
    // `input: false` makes Better Auth's own endpoints refuse to set a field,
    // so only the hub's server code writes it, after its own checks.
    additionalFields: {
      displayName: { type: "string", required: false, input: false },
      timeZone: { type: "string", required: false, input: false },
    },
  },
  account: {
    modelName: "authAccount",
  },
  rateLimit: {
    enabled: true,
    storage: "database",
    window: 60,
    max: 100,
    customRules: {
      "/sign-in/email": { window: 60, max: 5 },
      "/sign-up/email": { window: 60, max: 5 },
      "/send-verification-email": { window: 300, max: 3 },
      "/two-factor/send-otp": { window: 300, max: 5 },
      "/forget-password": { window: 300, max: 3 },
    },
  },
  plugins: [
    nextCookies(),
    // Ahead of twoFactor(), so a guest signing in as a two-factor player is
    // deleted at the password step. twoFactor() withholds that player's
    // session until the code step, which this plugin never sees, so running
    // after it would leave the guest behind.
    anonymous({
      // `.invalid` is reserved, so no mail meant for a guest can reach anyone.
      emailDomainName: "guest.invalid",
    }),
    twoFactor({
      otpOptions: {
        async sendOTP({ user, otp }) {
          if (await isEmailSuppressed(user.email)) {
            console.warn("Skipped OTP email to suppressed address", {
              user_id: user.id,
            });
            return;
          }
          await sendOTPEmail({ email: user.email, otp });
        },
      },
      skipVerificationOnEnable: true,
    }),
  ],
});
