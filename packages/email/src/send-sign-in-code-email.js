import { APP_NAME } from "@workspace/config";

import { sendEmail } from "./send-email.js";
import { wordmarkPng } from "./wordmark-png.js";

const FONT_STACK =
  "-apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, Helvetica, Arial, sans-serif";

const WORDMARK_CONTENT_ID = "wordmark";

const colors = {
  white: "#ffffff",
  // The --border token's mix, ink 10% into white.
  border: "#e4e6ea",
  ink: "#13213c",
  ink2: "#4d5b77",
  sun: "#ffc93c",
};

/**
 * One email serves both kinds of code, signing in and adding an email.
 *
 * @param {{ code: string, expiresInMinutes: number }} details
 * @returns {{
 *   subject: string,
 *   html: string,
 *   text: string,
 *   attachments: { filename: string, content: string, inlineContentId: string }[],
 * }}
 */
function renderSignInCodeEmail({ code, expiresInMinutes }) {
  const subject = `Your ${APP_NAME} sign-in code`;
  const intro = "Enter this code to sign in or add your email.";
  const expiry = `This code lasts ${expiresInMinutes} minutes.`;
  const ignore = "If you didn't ask for this code, you can ignore this email.";

  // The code is one run of digits, spaced by letter-spacing rather than spaces,
  // so copying it or a phone's code autofill gets every digit. Its left padding
  // matches the spacing after the last digit, which centres the digits. The
  // wordmark's alt text keeps the text logo's look where images are held back.
  const html = `<!doctype html>
<html lang="en">
  <head>
    <meta charset="utf-8">
    <meta name="viewport" content="width=device-width, initial-scale=1">
    <meta name="color-scheme" content="light">
    <meta name="supported-color-schemes" content="light">
    <title>${subject}</title>
  </head>
  <body style="margin: 0; padding: 0; background-color: ${colors.white};">
    <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" bgcolor="${colors.white}" style="background-color: ${colors.white};">
      <tr>
        <td align="center" style="padding: 40px 16px;">
          <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0" style="max-width: 440px; font-family: ${FONT_STACK}; color: ${colors.ink};">
            <tr>
              <td align="center" style="padding: 0 0 24px;"><img src="cid:${WORDMARK_CONTENT_ID}" width="${wordmarkPng.width}" height="${wordmarkPng.height}" alt="${APP_NAME}" style="display: block; margin: 0 auto; border: 0; font-size: 28px; font-weight: 800; letter-spacing: -0.03em; line-height: 1; color: ${colors.ink};"></td>
            </tr>
            <tr>
              <td bgcolor="${colors.white}" style="padding: 36px 28px; background-color: ${colors.white}; border: 1px solid ${colors.border}; border-radius: 30px;">
                <h1 style="margin: 0 0 8px; font-size: 22px; font-weight: 800; letter-spacing: -0.035em; line-height: 1.2;">Your sign-in code</h1>
                <p style="margin: 0 0 24px; font-size: 15px; line-height: 1.45; color: ${colors.ink2};">${intro}</p>
                <table role="presentation" width="100%" cellpadding="0" cellspacing="0" border="0">
                  <tr>
                    <td align="center" bgcolor="${colors.sun}" style="padding: 18px 0 18px 12px; background-color: ${colors.sun}; border-radius: 18px; font-size: 40px; font-weight: 800; letter-spacing: 12px; line-height: 1;">${code}</td>
                  </tr>
                </table>
                <p style="margin: 24px 0 0; font-size: 15px; line-height: 1.45;">${expiry}</p>
                <p style="margin: 24px 0 0; padding: 20px 0 0; border-top: 1px solid ${colors.border}; font-size: 13px; line-height: 1.45; color: ${colors.ink2};">${ignore}</p>
              </td>
            </tr>
          </table>
        </td>
      </tr>
    </table>
  </body>
</html>
`;

  const text = [
    APP_NAME,
    "",
    `Your sign-in code: ${code}`,
    "",
    intro,
    expiry,
    "",
    ignore,
    "",
  ].join("\n");

  const attachments = [
    {
      filename: "wordmark.png",
      content: wordmarkPng.base64,
      inlineContentId: WORDMARK_CONTENT_ID,
    },
  ];

  return { subject, html, text, attachments };
}

/**
 * Sends from the default sender, and throws when the email can't be sent, as
 * when Resend isn't set up.
 *
 * @param {object} details
 * @param {string} details.email
 * @param {string} details.code
 * @param {number} details.expiresInMinutes The auth package's code expiry, so
 *   the email and the sign-in page agree.
 */
export async function sendSignInCodeEmail({ email, code, expiresInMinutes }) {
  await sendEmail({
    to: email,
    ...renderSignInCodeEmail({ code, expiresInMinutes }),
  });
}
