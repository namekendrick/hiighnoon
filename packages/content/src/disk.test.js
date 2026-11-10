import { LAUNCH_DATE } from "@workspace/config";
import { describe, expect, it } from "vitest";

import { readSchedulesFromDisk } from "./disk.js";

describe("the schedules on disk", () => {
  it("pass for every game", async () => {
    const { problems } = await readSchedulesFromDisk();

    expect(problems).toEqual([]);
  });

  it.each(["iicebreaker", "piicasso"])(
    "start %s's schedule on the launch date",
    async (slug) => {
      const { schedules } = await readSchedulesFromDisk();
      const schedule = schedules.find(
        ({ contentType }) => contentType.slug === slug,
      );

      expect(schedule?.entries[0]?.date).toBe(LAUNCH_DATE);
    },
  );
});
