import { describe, expect, it } from "vitest";

import { revealMoveSchema } from "./reveal-move";

describe("revealMoveSchema", () => {
  it.each([
    ["start-reveal"],
    ["reveal-author"],
    ["next-answer"],
    ["end-reveal"],
    ["take-over"],
    ["host-reveal"],
  ])("accepts %s", (move) => {
    expect(revealMoveSchema.safeParse(move)).toEqual({
      success: true,
      data: move,
    });
  });

  it.each([
    ["a move the reveal doesn't have", "skip-answer"],
    ["a name every object has", "toString"],
    ["nothing", undefined],
  ])("refuses %s, saying it isn't a move", (_, move) => {
    expect(revealMoveSchema.safeParse(move).error.issues[0].message).toBe(
      "That isn't a move on the reveal.",
    );
  });
});
