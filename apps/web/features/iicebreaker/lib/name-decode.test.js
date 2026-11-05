import { describe, expect, it } from "vitest";

import { nameDecode } from "./name-decode";

/**
 * A random source, like `crypto.getRandomValues`, that fills each array it's
 * given from `values`, over and over.
 *
 * @param {number[]} values
 * @returns {(array: Uint32Array) => Uint32Array}
 */
const randomSourceOf = (values) => (array) => {
  for (let i = 0; i < array.length; i += 1)
    array[i] = values[i % values.length];
  return array;
};

/**
 * A random source that fills each array it's given with 0, 1, 2 and so on, so
 * no two of its values are the same.
 *
 * @param {Uint32Array} array
 * @returns {Uint32Array}
 */
const counting = (array) => array.map((_, index) => index);

describe("nameDecode", () => {
  it.each([-10, 0, 1000, 1999])(
    "scrambles every character but the spaces until 2 seconds: after %i ms",
    (elapsed) => {
      const decode = nameDecode("Ada Lovelace", randomSourceOf([25]));

      expect(decode(elapsed)).toEqual({
        text: "ZZZ ZZZZZZZZ",
        isDecoded: false,
        isRainbow: false,
        isPlaying: true,
      });
    },
  );

  it("scrambles to letters from A to Z, in either case, drawn from its random source", () => {
    const letters = Array.from(
      { length: 104 },
      (_, value) => nameDecode("Q", randomSourceOf([value]))(0).text,
    );

    expect([...new Set(letters)].sort().join("")).toBe(
      "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz",
    );
  });

  it("redraws the scrambled letters every 100 ms", () => {
    const decode = nameDecode("Ada Lovelace", counting);
    const textAt = (/** @type {number} */ elapsed) => decode(elapsed).text;

    expect(textAt(99)).toBe(textAt(0));
    expect(textAt(100)).not.toBe(textAt(99));
    expect(textAt(199)).toBe(textAt(100));
    expect(textAt(1999)).not.toBe(textAt(1899));
  });

  it.each([
    [2000, "ZZZ ZZZZZZZZ"],
    [2001, "AZZ ZZZZZZZZ"],
    [3500, "Ada LoZZZZZZ"],
    [4750, "Ada LovelacZ"],
    [4751, "Ada Lovelace"],
  ])(
    "decodes the name left to right over the next 3 seconds: after %i ms, %j",
    (elapsed, text) => {
      const decode = nameDecode("Ada Lovelace", randomSourceOf([25]));

      expect(decode(elapsed)).toEqual({
        text,
        isDecoded: false,
        isRainbow: false,
        isPlaying: true,
      });
    },
  );

  it.each([
    [5000, true, true],
    [6999, true, true],
    [7000, false, false],
    [60000, false, false],
  ])(
    "sweeps the decoded name in rainbow until 7 seconds, then shows it plain: after %i ms, in rainbow %s",
    (elapsed, isRainbow, isPlaying) => {
      const decode = nameDecode("Ada Lovelace", randomSourceOf([25]));

      expect(decode(elapsed)).toEqual({
        text: "Ada Lovelace",
        isDecoded: true,
        isRainbow,
        isPlaying,
      });
    },
  );

  it("shows the name plain at once for an author revealed before the decode could begin", () => {
    const decode = nameDecode("Ada Lovelace", randomSourceOf([25]));

    expect(decode(Infinity)).toEqual({
      text: "Ada Lovelace",
      isDecoded: true,
      isRainbow: false,
      isPlaying: false,
    });
  });

  it("keeps redrawing the letters it hasn't decoded yet", () => {
    const decode = nameDecode("Ada Lovelace", counting);

    expect(decode(3550).text).not.toBe(decode(3450).text);
    expect(decode(3550).text.slice(0, 6)).toBe("Ada Lo");
  });

  it("gives the same frames from the same random source", () => {
    const moments = [0, 450, 1999, 2600, 4200, 4999];
    const framesFrom = (/** @type {number[]} */ values) => {
      const decode = nameDecode("Ada Lovelace", randomSourceOf(values));
      return moments.map((elapsed) => decode(elapsed));
    };
    const values = [7, 51, 18, 33, 2, 40, 26, 9];

    expect(framesFrom(values)).toEqual(framesFrom(values));
    expect(framesFrom(values)).not.toEqual(framesFrom([...values].reverse()));
  });

  it("gives the same frame at a moment however often it's asked", () => {
    const decode = nameDecode("Ada Lovelace");

    expect(decode(1234)).toEqual(decode(1234));
  });

  it.each([
    [0, "ZZZ Z"],
    [3800, "Zoe\u0301 Z"],
    [5000, "Zoe\u0301 👩🏽‍💻"],
  ])(
    "never splits an emoji or a letter with its accent: after %i ms, %j",
    (elapsed, text) => {
      const decode = nameDecode("Zoe\u0301 👩🏽‍💻", randomSourceOf([25]));

      expect(decode(elapsed).text).toBe(text);
    },
  );

  it.each([
    [-10, true],
    [0, true],
    [1999, true],
    [2000, false],
    [Infinity, false],
  ])(
    "with reduced motion, shows the name whole at once, in rainbow for its 2 seconds, and plays nothing: after %i ms, in rainbow %s",
    (elapsed, isRainbow) => {
      const decode = nameDecode("Ada Lovelace", randomSourceOf([25]));

      expect(decode(elapsed, { reducedMotion: true })).toEqual({
        text: "Ada Lovelace",
        isDecoded: true,
        isRainbow,
        isPlaying: false,
      });
    },
  );
});
