import { APP_NAME } from "@workspace/config";

import { sendEmail } from "./send-email.js";

export const sendOTPEmail = async ({ email, otp }) => {
  await sendEmail({
    to: email,
    subject: `Your ${APP_NAME} verification code`,
    html: `<p>Your verification code is: <strong>${otp}</strong></p><p>This code expires in 5 minutes.</p>`,
  });
};
