import { describe, expect, it } from "vitest";

import { initialsOf } from "./initials";

describe("initialsOf", () => {
  it.each([
    ["Ada Lovelace", "AL"],
    ["Grace Brewster Hopper", "GB"],
  ])(
    "gives %s the first character of each of the first two words",
    (displayName, initials) => {
      expect(initialsOf(displayName)).toBe(initials);
    },
  );

  it.each([
    ["Ada", "AD"],
    ["Q", "Q"],
  ])(
    "gives the one-word name %s its first two characters",
    (displayName, initials) => {
      expect(initialsOf(displayName)).toBe(initials);
    },
  );

  it.each([
    ["ada lovelace", "AL"],
    ["ada", "AD"],
  ])("writes %s's initials in capitals", (displayName, initials) => {
    expect(initialsOf(displayName)).toBe(initials);
  });

  it.each([
    ["  Ada   Lovelace  ", "AL"],
    [" Ada ", "AD"],
  ])("passes over the extra spaces in %j", (displayName, initials) => {
    expect(initialsOf(displayName)).toBe(initials);
  });

  it.each([
    ["👩‍💻 Coder", "👩‍💻C"],
    ["🇳🇿 Kiwi", "🇳🇿K"],
    ["🦊fox", "🦊F"],
  ])("keeps the emoji in %s whole", (displayName, initials) => {
    expect(initialsOf(displayName)).toBe(initials);
  });

  it("gives 山田太郎, in a script written without spaces, its first two characters", () => {
    expect(initialsOf("山田太郎")).toBe("山田");
  });

  it("keeps the vowel mark in the Thai name สุดา with the letter it sits on", () => {
    expect(initialsOf("สุดา")).toBe("สุด");
  });
});
