import { describe, expect, it } from "vitest";

import { answerLabel } from "./answer-label";

const ADA = { displayName: "Ada Lovelace", isViewer: false };
const VIEWER = { displayName: "Grace Hopper", isViewer: true };

describe("answerLabel", () => {
  it("names another player's answer by their display name", () => {
    expect(answerLabel(ADA)).toBe("Ada Lovelace's answer");
  });

  it("calls the viewer's own answer theirs", () => {
    expect(answerLabel(VIEWER)).toBe("your answer");
  });

  it("starts a sentence with the viewer's own answer", () => {
    expect(answerLabel(VIEWER, { startsSentence: true })).toBe("Your answer");
  });

  it("leaves a display name as it is at the start of a sentence", () => {
    const ada = { displayName: "ada", isViewer: false };

    expect(answerLabel(ada, { startsSentence: true })).toBe("ada's answer");
  });
});
