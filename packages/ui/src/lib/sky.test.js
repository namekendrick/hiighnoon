import { describe, expect, it } from "vitest";

import { skyAt } from "./sky.js";

describe("skyAt", () => {
  /* eslint-disable guardrails/no-color-literals -- skyAt returns hex strings, so its expected colours are written as hex. */
  it.each([
    ["midnight at the start of the day", 0, "#0d1633", "#1c2b5a"],
    ["the noon stop", 12, "#3c97ff", "#cde8ff"],
    ["halfway from 10 to noon", 11, "#4ba3ff", "#d2eaff"],
    ["2:20 pm", 14 + 20 / 60, "#50a3ff", "#dbedff"],
    ["halfway from 21 to midnight", 22.5, "#101938", "#243366"],
    ["midnight at the end of the day", 24, "#0d1633", "#1c2b5a"],
    ["25, which wraps to 1 am", 25, "#121a3c", "#474261"],
    ["-1, which wraps to 11 pm", -1, "#0f1836", "#213062"],
  ])("colours the sky at %s", (_, hour, top, horizon) => {
    expect(skyAt(hour)).toEqual({ top, horizon });
  });
  /* eslint-enable guardrails/no-color-literals */
});
