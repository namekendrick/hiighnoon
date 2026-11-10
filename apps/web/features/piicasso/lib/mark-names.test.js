import { describe, expect, it } from "vitest";

import { PHRASE_MARKS } from "@workspace/content";

import { MARK_NAMES } from "./mark-names";

describe("MARK_NAMES", () => {
  it.each(PHRASE_MARKS)(
    "names %j, which a phrase may hold, in words",
    (mark) => {
      expect(MARK_NAMES[mark]).toMatch(/^[a-z]+( [a-z]+)*$/);
    },
  );
});
