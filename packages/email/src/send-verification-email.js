import { APP_NAME } from "@workspace/config";

import { sendEmail } from "./send-email.js";

export const sendVerificationEmail = async ({ email, url }) => {
  await sendEmail({
    to: email,
    subject: "Verify your email address",
    html: `
      <div style="font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 480px; margin: 0 auto; padding: 40px 20px;">
        <h1 style="font-size: 24px; font-weight: 700; margin-bottom: 8px;">${APP_NAME}</h1>
        <h2 style="font-size: 18px; font-weight: 600; margin-bottom: 16px;">Verify your email address</h2>
        <p style="color: #555; font-size: 14px; line-height: 1.6; margin-bottom: 24px;">
          Click the button below to verify your email address and get started.
        </p>
        <a
          href="${url}"
          style="display: inline-block; background-color: #000; color: #fff; padding: 12px 24px; border-radius: 6px; text-decoration: none; font-size: 14px; font-weight: 500;"
        >
          Verify Email
        </a>
        <p style="color: #999; font-size: 12px; line-height: 1.5; margin-top: 32px;">
          If you didn't create an account with ${APP_NAME}, you can safely ignore this email.
        </p>
      </div>
    `,
  });
};
