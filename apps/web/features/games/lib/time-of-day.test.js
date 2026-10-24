import { describe, expect, it } from "vitest";

import { clockTime, greetingAt } from "./time-of-day";

describe("greetingAt", () => {
  it.each([
    ["midnight", 0, "Up late?"],
    ["4:59 am", 4 + 59 / 60, "Up late?"],
    ["5:00 am", 5, "Good morning."],
    ["11:29 am", 11 + 29 / 60, "Good morning."],
    ["11:30 am", 11.5, "It's high noon."],
    ["12:29 pm", 12 + 29 / 60, "It's high noon."],
    ["12:30 pm", 12.5, "Good afternoon."],
    ["4:59 pm", 16 + 59 / 60, "Good afternoon."],
    ["5:00 pm", 17, "Good evening."],
    ["8:29 pm", 20 + 29 / 60, "Good evening."],
    ["8:30 pm", 20.5, "Night owl?"],
    ["11:59 pm", 23 + 59 / 60, "Night owl?"],
  ])("greets the player at %s", (_, hour, greeting) => {
    expect(greetingAt(hour)).toBe(greeting);
  });
});

describe("clockTime", () => {
  it.each([
    ["midnight", 0, "12:00 am"],
    ["4 minutes past noon", 12 + 4 / 60, "12:04 pm"],
    ["half past 1 in the afternoon", 13.5, "1:30 pm"],
  ])("reads the clock at %s", (_, hour, time) => {
    expect(clockTime(hour)).toBe(time);
  });
});
