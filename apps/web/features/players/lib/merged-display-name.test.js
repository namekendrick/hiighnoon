import { describe, expect, it } from "vitest";

import { mergedDisplayName } from "./merged-display-name";

describe("mergedDisplayName", () => {
  it("keeps the registered player's display name over the guest's", () => {
    expect(mergedDisplayName({ guestName: "Grace", playerName: "Ada" })).toBe(
      "Ada",
    );
  });

  it("uses the guest's display name when the registered player has none", () => {
    expect(mergedDisplayName({ guestName: "Grace", playerName: null })).toBe(
      "Grace",
    );
  });

  it("stays empty when neither has a display name", () => {
    expect(mergedDisplayName({ guestName: null, playerName: null })).toBeNull();
  });
});
