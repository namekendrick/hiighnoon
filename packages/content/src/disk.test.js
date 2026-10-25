import { LAUNCH_DATE } from "@workspace/config";
import { describe, expect, it } from "vitest";

import { readSchedulesFromDisk } from "./disk.js";

describe("the schedules on disk", () => {
  it("pass for every game", async () => {
    const { problems } = await readSchedulesFromDisk();

    expect(problems).toEqual([]);
  });

  it("start iicebreaker's questions on the launch date", async () => {
    const { schedules } = await readSchedulesFromDisk();
    const iicebreaker = schedules.find(
      ({ contentType }) => contentType.slug === "iicebreaker",
    );

    expect(iicebreaker?.entries[0]?.date).toBe(LAUNCH_DATE);
  });
});
