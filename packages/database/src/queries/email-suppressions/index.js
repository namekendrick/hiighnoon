import { prisma } from "@workspace/database";

/**
 * Whether `email` bounced or complained before, as the Resend webhook records.
 *
 * @param {string} email
 * @returns {Promise<boolean>}
 */
export async function isEmailSuppressed(email) {
  const suppression = await prisma.emailSuppression.findUnique({
    where: { email: email.toLowerCase() },
    select: { email: true },
  });
  return Boolean(suppression);
}
