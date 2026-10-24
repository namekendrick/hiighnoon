import { describe, expect, it } from "vitest";

import { displayNameSchema } from "./display-name";

describe("displayNameSchema", () => {
  it("trims the spaces around a display name", () => {
    expect(
      displayNameSchema.parse({ displayName: "  Ada Lovelace  " }),
    ).toEqual({ displayName: "Ada Lovelace" });
  });

  it("accepts a display name of 30 characters", () => {
    const displayName = "x".repeat(30);

    expect(displayNameSchema.safeParse({ displayName }).success).toBe(true);
  });

  it("refuses a display name of 31 characters", () => {
    const displayName = "x".repeat(31);

    expect(displayNameSchema.safeParse({ displayName }).success).toBe(false);
  });

  it("counts the length after trimming, so spaces around 30 characters pass", () => {
    const displayName = ` ${"x".repeat(30)} `;

    expect(displayNameSchema.safeParse({ displayName }).success).toBe(true);
  });

  it("counts code points, so 16 emoji fit", () => {
    const displayName = "🦄".repeat(16);

    expect(displayNameSchema.parse({ displayName })).toEqual({ displayName });
  });

  it("counts each combining accent, so 16 letters that each carry one don't fit", () => {
    const displayName = "e\u0301".repeat(16);

    expect(displayNameSchema.safeParse({ displayName }).success).toBe(false);
  });

  it("refuses a blank display name", () => {
    expect(displayNameSchema.safeParse({ displayName: "" }).success).toBe(
      false,
    );
  });

  it("refuses a display name of only whitespace", () => {
    expect(displayNameSchema.safeParse({ displayName: " \t  " }).success).toBe(
      false,
    );
  });

  it.each([
    ["a zero-width space", "\u200B"],
    ["word joiners", "\u2060\u2060"],
    ["a combining accent", "\u0301"],
    ["zero-width joiners", "\u200D\u200D"],
  ])(
    "refuses a display name of only %s, which shows nothing",
    (_, displayName) => {
      expect(displayNameSchema.safeParse({ displayName }).success).toBe(false);
    },
  );

  it.each([
    ["a line feed", "Ada\nLovelace"],
    ["a carriage return and line feed", "Ada\r\nLovelace"],
    ["a Unicode line separator", "Ada\u2028Lovelace"],
    ["a Unicode paragraph separator", "Ada\u2029Lovelace"],
  ])("refuses a multi-line display name split by %s", (_, displayName) => {
    expect(displayNameSchema.safeParse({ displayName }).success).toBe(false);
  });

  it.each([
    ["a tab", "Ada\tLovelace"],
    ["a null character", "Ada\u0000"],
    ["an escape character", "\u001b[31mAda"],
  ])("refuses a display name holding %s", (_, displayName) => {
    expect(displayNameSchema.safeParse({ displayName }).success).toBe(false);
  });

  it.each([
    ["a right-to-left override", "\u202EAda"],
    ["a right-to-left mark", "Ada\u200F"],
    ["a right-to-left isolate", "\u2067Ada\u2069"],
    ["an Arabic letter mark", "\u061CAda"],
  ])(
    "refuses a display name holding %s, which reorders the text around it",
    (_, displayName) => {
      expect(displayNameSchema.safeParse({ displayName }).success).toBe(false);
    },
  );

  it.each(["Zoë", "李小龙", "👩🏽‍💻 Priya"])(
    "accepts %s, with any script, accents and emoji",
    (displayName) => {
      expect(displayNameSchema.parse({ displayName })).toEqual({
        displayName,
      });
    },
  );

  it.each([
    ["a zero-width joiner, as in an emoji sequence", "👩🏽\u200D💻 Priya"],
    ["a zero-width non-joiner, as some scripts need", "علی\u200Cرضا"],
  ])("accepts a display name holding %s", (_, displayName) => {
    expect(displayNameSchema.parse({ displayName })).toEqual({ displayName });
  });
});
