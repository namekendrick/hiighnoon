/**
 * Whether `error` is the Prisma error with `code`, such as P2002 for a unique
 * constraint refusing a write. It's matched by code alone: under `next dev`,
 * the client pinned to `globalThis` can come from another copy of Prisma's
 * module, whose errors fail `instanceof Prisma.PrismaClientKnownRequestError`.
 *
 * @param {unknown} error What was thrown.
 * @param {string} code
 * @returns {boolean}
 */
export function isPrismaError(error, code) {
  return error?.code === code;
}
