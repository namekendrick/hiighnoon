import { describe, expect, it } from "vitest";

import { isGuestEmail } from "../constants.js";

describe("isGuestEmail", () => {
  it("recognises a guest's placeholder address", () => {
    expect(isGuestEmail("temp-q8f2kx@guest.invalid")).toBe(true);
  });

  it("recognises the guest domain written in capitals", () => {
    expect(isGuestEmail("Temp-Q8F2KX@Guest.Invalid")).toBe(true);
  });

  it("doesn't take a registered player's address for a guest's", () => {
    expect(isGuestEmail("ada@example.test")).toBe(false);
  });

  it("doesn't take a domain that only ends in the guest domain for it", () => {
    expect(isGuestEmail("ada@notguest.invalid")).toBe(false);
  });
});
