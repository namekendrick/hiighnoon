import { describe, expect, it } from "vitest";

import { roomStage } from "./room-stage";

describe("roomStage", () => {
  it.each([
    ["a player in it", { viewerIsIn: true, isFull: false }],
    ["a player in it when it's full", { viewerIsIn: true, isFull: true }],
    ["anyone outside it", { viewerIsIn: false, isFull: false }],
    ["anyone outside it when it's full", { viewerIsIn: false, isFull: true }],
  ])("is closed for %s once the room has closed", (_, viewer) => {
    expect(roomStage({ isOpen: false, ...viewer })).toBe("closed");
  });

  it.each([
    ["isn't full", false],
    ["is full", true],
  ])(
    "puts a player with a place in an open room that %s in it",
    (_, isFull) => {
      expect(roomStage({ isOpen: true, viewerIsIn: true, isFull })).toBe("in");
    },
  );

  it("is full for anyone outside a full open room", () => {
    expect(roomStage({ isOpen: true, viewerIsIn: false, isFull: true })).toBe(
      "full",
    );
  });

  it("is joinable for anyone outside an open room with space", () => {
    expect(roomStage({ isOpen: true, viewerIsIn: false, isFull: false })).toBe(
      "joinable",
    );
  });
});
