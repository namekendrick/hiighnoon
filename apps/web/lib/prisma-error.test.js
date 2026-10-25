import { describe, expect, it } from "vitest";

import { isPrismaError } from "./prisma-error";

/** Prisma's error as another copy of its module makes it. */
class PrismaClientKnownRequestError extends Error {
  /**
   * @param {string} message
   * @param {{ code: string }} details
   */
  constructor(message, { code }) {
    super(message);
    this.code = code;
  }
}

describe("isPrismaError", () => {
  it("matches an error from any copy of Prisma's module by its code", () => {
    const error = new PrismaClientKnownRequestError(
      "Unique constraint failed on the fields: (`code`)",
      { code: "P2002" },
    );

    expect(isPrismaError(error, "P2002")).toBe(true);
  });

  it("doesn't match a Prisma error with another code", () => {
    const error = new PrismaClientKnownRequestError(
      "Foreign key constraint violated",
      { code: "P2003" },
    );

    expect(isPrismaError(error, "P2002")).toBe(false);
  });

  it.each([
    ["an error without a code", new Error("Connection terminated")],
    ["a thrown string", "P2002"],
    ["nothing", undefined],
  ])("doesn't match %s", (_, error) => {
    expect(isPrismaError(error, "P2002")).toBe(false);
  });
});
