import { describe, expect, it } from "vitest";

import { SIGN_IN_CODE_LENGTH } from "@workspace/auth/constants";

import { codeSchema, emailSchema } from "./sign-in-code";

describe("emailSchema", () => {
  it("trims the spaces around an email", () => {
    expect(emailSchema.parse("  ada@example.com  ")).toBe("ada@example.com");
  });

  it("lowercases an email", () => {
    expect(emailSchema.parse("Ada.Lovelace@Example.COM")).toBe(
      "ada.lovelace@example.com",
    );
  });

  it.each([
    ["an empty email", ""],
    ["an email of only spaces", "   "],
    ["an email without an @", "ada.example.com"],
    ["an email with nothing before the @", "@example.com"],
    ["an email with nothing after the @", "ada@"],
    ["an email with two @", "ada@@example.com"],
    ["an email with a space inside", "ada lovelace@example.com"],
    ["an email whose domain has no dot", "ada@example"],
  ])("refuses %s", (_, email) => {
    expect(emailSchema.safeParse(email).success).toBe(false);
  });

  it("refuses a guest's placeholder address", () => {
    expect(emailSchema.safeParse("temp-abc123@guest.invalid").success).toBe(
      false,
    );
  });

  it("refuses the guest domain written in capitals", () => {
    expect(emailSchema.safeParse("Temp-ABC123@Guest.Invalid").success).toBe(
      false,
    );
  });
});

describe("codeSchema", () => {
  it("accepts 6 digits", () => {
    expect(codeSchema.parse("042917")).toBe("042917");
  });

  it("removes the spaces inside a code, as in a pasted 123 456", () => {
    expect(codeSchema.parse("123 456")).toBe("123456");
  });

  it("accepts as many digits as SIGN_IN_CODE_LENGTH, the length of the codes the plugin issues", () => {
    const code = "9".repeat(SIGN_IN_CODE_LENGTH);
    expect(codeSchema.parse(code)).toBe(code);
  });

  it.each([
    ["a code with letters", "12a456"],
    ["5 digits", "12345"],
    ["7 digits", "1234567"],
  ])("refuses %s", (_, code) => {
    expect(codeSchema.safeParse(code).success).toBe(false);
  });
});
