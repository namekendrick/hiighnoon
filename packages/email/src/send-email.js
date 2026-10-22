import { APP_NAME } from "@workspace/config";

import { resend } from "./client.js";

/**
 * The From header every email carries unless its payload sets one: the
 * product name at the deployment's verified Resend sender address.
 */
function defaultFrom() {
  const address = process.env.EMAIL_FROM_ADDRESS;
  if (!address) throw new Error("EMAIL_FROM_ADDRESS is not set");
  return `${APP_NAME} <${address}>`;
}

export async function sendEmail({ from = defaultFrom(), ...payload }) {
  const { data, error } = await resend.emails.send({ from, ...payload });

  if (error) throw new Error(error.message ?? "Failed to send email");

  return data;
}
