import { describe, expect, it } from "vitest";

import {
  arcHalfSpan,
  hourAcross,
  hourAfterKey,
  sunAcross,
  sunProgress,
} from "./sun";

const SEMICIRCLE = 90;
const THIRD_OF_A_CIRCLE = 60;

describe("sunProgress", () => {
  it.each([
    ["6 am, at the arc's morning end", 6, 0],
    ["9 am", 9, 0.25],
    ["noon, at the top", 12, 0.5],
    ["3 pm", 15, 0.75],
    ["6 pm, at the arc's evening end", 18, 1],
  ])("follows the day at %s", (_, hour, progress) => {
    expect(sunProgress(hour)).toBeCloseTo(progress, 10);
  });

  it.each([
    ["6:01 pm", 18 + 1 / 60],
    ["10 pm", 22],
    ["11:59 pm", 23 + 59 / 60],
  ])("rests the sun at the arc's evening end at %s", (_, hour) => {
    expect(sunProgress(hour)).toBe(1);
  });

  it.each([
    ["midnight", 0],
    ["3 am", 3],
    ["5:59 am", 5 + 59 / 60],
  ])("rests the sun at the arc's morning end at %s", (_, hour) => {
    expect(sunProgress(hour)).toBe(0);
  });
});

describe("arcHalfSpan", () => {
  it.each([
    ["a semicircle, twice as wide as it's tall", 200, 100, SEMICIRCLE],
    [
      "a third of a circle, √3 times as wide as twice its height",
      173.205,
      50,
      THIRD_OF_A_CIRCLE,
    ],
  ])("measures %s", (_, width, height, halfSpan) => {
    expect(arcHalfSpan(width, height)).toBeCloseTo(halfSpan, 3);
  });
});

describe.each([
  ["a semicircle", SEMICIRCLE, 0.1464, 0.8536],
  ["a third of a circle", THIRD_OF_A_CIRCLE, 0.2113, 0.7887],
])("on %s", (_, halfSpan, nineAm, threePm) => {
  it.each([
    ["6 am, at the arc's left end", 0, 0],
    ["9 am, partway up the left side", 0.25, nineAm],
    ["noon, at the top centre", 0.5, 0.5],
    ["3 pm, partway down the right side", 0.75, threePm],
    ["6 pm, at the arc's right end", 1, 1],
  ])("places the sun across the arc at %s", (_, progress, across) => {
    expect(sunAcross(progress, halfSpan)).toBeCloseTo(across, 4);
  });

  it.each([
    ["past the arc's left end", -0.2, 6],
    ["past the arc's right end", 1.3, 18],
  ])("stops a drag %s", (_, across, hour) => {
    expect(hourAcross(across, halfSpan)).toBe(hour);
  });

  it.each([
    ["6 am", 6],
    ["7:15 am", 7.25],
    ["9 am", 9],
    ["11:30 am", 11.5],
    ["noon", 12],
    ["2:40 pm", 14 + 40 / 60],
    ["5:45 pm", 17.75],
    ["6 pm", 18],
  ])("finds %s again under its own sun", (_, hour) => {
    const across = sunAcross(sunProgress(hour), halfSpan);
    expect(hourAcross(across, halfSpan)).toBeCloseTo(hour, 10);
  });
});

describe("hourAcross", () => {
  it.each([
    ["the arc's left end", 0, 6],
    ["a quarter of the way across", 0.25, 10],
    ["the middle", 0.5, 12],
    ["three quarters of the way across", 0.75, 14],
    ["the arc's right end", 1, 18],
  ])(
    "shows the hour under the pointer on a semicircle at %s",
    (_, across, hour) => {
      expect(hourAcross(across, SEMICIRCLE)).toBeCloseTo(hour, 10);
    },
  );

  it("settles on a whole minute, 10:26 am rather than 10:25.7", () => {
    expect(hourAcross(0.3, SEMICIRCLE)).toBeCloseTo(10 + 26 / 60, 10);
  });
});

describe("hourAfterKey", () => {
  it.each([
    ["ArrowRight", 14.25],
    ["ArrowUp", 14.25],
    ["ArrowLeft", 13.75],
    ["ArrowDown", 13.75],
    ["PageUp", 15],
    ["PageDown", 13],
    ["Home", 6],
    ["End", 18],
  ])("moves the sun from 2 pm with %s", (key, hour) => {
    expect(hourAfterKey(14, key)).toBe(hour);
  });

  it.each([
    ["5:50 pm", "ArrowRight", 17 + 50 / 60, 18],
    ["5:30 pm", "PageUp", 17.5, 18],
    ["6:10 am", "ArrowLeft", 6 + 10 / 60, 6],
    ["6:30 am", "PageDown", 6.5, 6],
  ])("stops at the arc's end from %s with %s", (_, key, from, hour) => {
    expect(hourAfterKey(from, key)).toBe(hour);
  });

  it.each([
    ["10 pm", "ArrowLeft", 22, 17.75],
    ["10 pm", "ArrowRight", 22, 18],
    ["3 am", "ArrowRight", 3, 6.25],
    ["3 am", "ArrowLeft", 3, 6],
  ])("steps from where the sun rests at %s with %s", (_, key, from, hour) => {
    expect(hourAfterKey(from, key)).toBe(hour);
  });

  it.each(["Tab", "Enter", " ", "a"])("leaves the sun alone for %j", (key) => {
    expect(hourAfterKey(14, key)).toBeNull();
  });
});
