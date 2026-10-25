import { describe, expect, it } from "vitest";

import { newRoomCode, readRoomCode } from "./room-code";

/**
 * A random source, like `crypto.getRandomValues`, that fills each array it's
 * given with the next of `bytes`.
 *
 * @param {number[]} bytes
 * @returns {(array: Uint8Array) => Uint8Array}
 */
const randomSourceOf = (bytes) => {
  const remaining = [...bytes];
  return (array) => {
    for (let i = 0; i < array.length; i += 1) {
      if (remaining.length === 0) throw new Error("The random source ran out");
      array[i] = remaining.shift();
    }
    return array;
  };
};

describe("newRoomCode", () => {
  it("makes a code of 6 characters, one from each of the source's random bytes", () => {
    expect(newRoomCode(randomSourceOf([0, 1, 8, 9, 29, 30]))).toBe("23abyz");
  });

  it("draws from lowercase letters and digits, without the look-alikes 0, 1, i, l and o", () => {
    const source = randomSourceOf(Array.from({ length: 36 }, (_, i) => i % 31));
    const codes = Array.from({ length: 6 }, () => newRoomCode(source));

    expect([...new Set(codes.join(""))].sort().join("")).toBe(
      "23456789abcdefghjkmnpqrstuvwxyz",
    );
  });

  it("draws a byte from 248 up again, so every character is as likely as any other", () => {
    const source = randomSourceOf([248, 255, 31, 62, 247, 92, 0, 1]);

    expect(newRoomCode(source)).toBe("22zz23");
  });

  it("makes a room code from the platform's random source when it's given none", () => {
    const code = newRoomCode();

    expect(readRoomCode(code)).toBe(code);
  });
});

describe("readRoomCode", () => {
  it("reads a room code", () => {
    expect(readRoomCode("k7m2qz")).toBe("k7m2qz");
  });

  it.each(["K7M2QZ", "k7M2qZ"])(
    "reads the capitals in %s as lowercase, so a code read out loud still opens its room",
    (segment) => {
      expect(readRoomCode(segment)).toBe("k7m2qz");
    },
  );

  it.each([
    "k7m2q0",
    "k7m2q1",
    "k7m2qi",
    "k7m2ql",
    "k7m2qo",
    "K7M2QI",
    "K7M2QO",
  ])("doesn't take %s, with a look-alike, for a room code", (segment) => {
    expect(readRoomCode(segment)).toBeNull();
  });

  it.each(["k7m2q", "k7m2qzz", ""])(
    "doesn't take %j, of the wrong length, for a room code",
    (segment) => {
      expect(readRoomCode(segment)).toBeNull();
    },
  );

  it.each(["k7m-qz", "k7m qz", "k7m2q_", "k7m2qé", "not-a-code"])(
    "doesn't take %j, with another character, for a room code",
    (segment) => {
      expect(readRoomCode(segment)).toBeNull();
    },
  );

  it.each([
    ["a number", 234567],
    ["a list holding a code", ["k7m2qz"]],
    ["nothing", undefined],
  ])("doesn't take %s, sent to an action, for a room code", (_, value) => {
    expect(readRoomCode(value)).toBeNull();
  });
});
