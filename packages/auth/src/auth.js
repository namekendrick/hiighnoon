import { betterAuth } from "better-auth";
import { prismaAdapter } from "better-auth/adapters/prisma";
import { nextCookies } from "better-auth/next-js";
import { twoFactor } from "better-auth/plugins";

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
