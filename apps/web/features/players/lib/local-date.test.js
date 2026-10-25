import { describe, expect, it, vi } from "vitest";

import { calendarDateIn, endOfLocalDate, localDateOf } from "./local-date";

const GUEST = {
  id: "guest-1",
  isGuest: true,
  email: "",
  displayName: "Grace",
  timeZone: "Pacific/Auckland",
};

const REGISTERED_PLAYER = {
  id: "player-1",
  isGuest: false,
  email: "ada@example.test",
  displayName: "Ada",
  timeZone: "America/Los_Angeles",
};

const INSTANT = new Date("2026-10-23T20:00:00.000Z");

describe("calendarDateIn", () => {
  it("gives Pacific/Auckland one date and America/Los_Angeles the day before at the same instant", () => {
    expect(calendarDateIn("Pacific/Auckland", INSTANT)).toBe("2026-10-24");
    expect(calendarDateIn("America/Los_Angeles", INSTANT)).toBe("2026-10-23");
  });

  it.each([
    ["UTC", "2026-10-23T23:59:59.999Z", "2026-10-24T00:00:00.000Z"],
    [
      "America/Los_Angeles",
      "2026-10-24T06:59:59.999Z",
      "2026-10-24T07:00:00.000Z",
    ],
    [
      "Pacific/Auckland",
      "2026-10-23T10:59:59.999Z",
      "2026-10-23T11:00:00.000Z",
    ],
  ])(
    "turns from 2026-10-23 to 2026-10-24 at local midnight in %s",
    (timeZone, lastMomentBefore, midnight) => {
      expect(calendarDateIn(timeZone, new Date(lastMomentBefore))).toBe(
        "2026-10-23",
      );
      expect(calendarDateIn(timeZone, new Date(midnight))).toBe("2026-10-24");
    },
  );

  it("keeps America/Los_Angeles on 2026-11-01 for all 25 hours of the day its clocks fall back", () => {
    const date = (moment) =>
      calendarDateIn("America/Los_Angeles", new Date(moment));

    expect(date("2026-11-01T06:59:59.999Z")).toBe("2026-10-31");
    expect(date("2026-11-01T07:00:00.000Z")).toBe("2026-11-01");
    expect(date("2026-11-02T07:59:59.999Z")).toBe("2026-11-01");
    expect(date("2026-11-02T08:00:00.000Z")).toBe("2026-11-02");
  });

  it("keeps Pacific/Auckland on 2026-09-27 for only the 23 hours of the day its clocks spring forward", () => {
    const date = (moment) =>
      calendarDateIn("Pacific/Auckland", new Date(moment));

    expect(date("2026-09-26T11:59:59.999Z")).toBe("2026-09-26");
    expect(date("2026-09-26T12:00:00.000Z")).toBe("2026-09-27");
    expect(date("2026-09-27T10:59:59.999Z")).toBe("2026-09-27");
    expect(date("2026-09-27T11:00:00.000Z")).toBe("2026-09-28");
  });

  it("turns the date over at 18:30 UTC in Asia/Kolkata, a half-hour zone", () => {
    const date = (moment) => calendarDateIn("Asia/Kolkata", new Date(moment));

    expect(date("2026-10-23T18:29:59.999Z")).toBe("2026-10-23");
    expect(date("2026-10-23T18:30:00.000Z")).toBe("2026-10-24");
  });
});

describe("localDateOf", () => {
  it("gives a guest in Pacific/Auckland one date and a registered player in America/Los_Angeles the day before", () => {
    expect(localDateOf(GUEST, INSTANT)).toBe("2026-10-24");
    expect(localDateOf(REGISTERED_PLAYER, INSTANT)).toBe("2026-10-23");
  });

  it("gives a player's local date today when no moment is given", () => {
    vi.useFakeTimers({ now: new Date("2030-01-01T05:00:00.000Z") });
    try {
      expect(localDateOf(REGISTERED_PLAYER)).toBe("2029-12-31");
    } finally {
      vi.useRealTimers();
    }
  });

  describe("just after midnight in UTC, while the Americas are still on the day before", () => {
    const justAfterUtcMidnight = new Date("2026-10-24T02:00:00.000Z");

    it("gives a guest whose browser hasn't reported a time zone the date in UTC", () => {
      const guest = { ...GUEST, timeZone: "" };

      expect(localDateOf(guest, justAfterUtcMidnight)).toBe("2026-10-24");
    });

    it.each(["Garbage/Zone", "-08:00"])(
      "gives a registered player with the bogus time zone %s the date in UTC",
      (timeZone) => {
        const player = { ...REGISTERED_PLAYER, timeZone };

        expect(localDateOf(player, justAfterUtcMidnight)).toBe("2026-10-24");
      },
    );

    it("gives nobody the date in UTC", () => {
      expect(localDateOf(null, justAfterUtcMidnight)).toBe("2026-10-24");
    });
  });
});

describe("endOfLocalDate", () => {
  it("ends the dates a guest in Pacific/Auckland and a registered player in America/Los_Angeles are on at one instant, a day apart, at each one's next midnight", () => {
    expect(localDateOf(GUEST, INSTANT)).toBe("2026-10-24");
    expect(endOfLocalDate(GUEST, "2026-10-24")).toEqual(
      new Date("2026-10-24T11:00:00.000Z"),
    );

    expect(localDateOf(REGISTERED_PLAYER, INSTANT)).toBe("2026-10-23");
    expect(endOfLocalDate(REGISTERED_PLAYER, "2026-10-23")).toEqual(
      new Date("2026-10-24T07:00:00.000Z"),
    );
  });

  it("gives America/Los_Angeles's 2026-11-01, the day its clocks fall back, 25 hours", () => {
    expect(endOfLocalDate(REGISTERED_PLAYER, "2026-10-31")).toEqual(
      new Date("2026-11-01T07:00:00.000Z"),
    );
    expect(endOfLocalDate(REGISTERED_PLAYER, "2026-11-01")).toEqual(
      new Date("2026-11-02T08:00:00.000Z"),
    );
  });

  it("gives America/Los_Angeles's 2026-03-08, the day its clocks spring forward, 23 hours", () => {
    expect(endOfLocalDate(REGISTERED_PLAYER, "2026-03-07")).toEqual(
      new Date("2026-03-08T08:00:00.000Z"),
    );
    expect(endOfLocalDate(REGISTERED_PLAYER, "2026-03-08")).toEqual(
      new Date("2026-03-09T07:00:00.000Z"),
    );
  });

  it("ends a date at 18:30 UTC in Asia/Kolkata, a half-hour zone", () => {
    const player = { ...REGISTERED_PLAYER, timeZone: "Asia/Kolkata" };

    expect(endOfLocalDate(player, "2026-10-23")).toEqual(
      new Date("2026-10-23T18:30:00.000Z"),
    );
  });

  it("ends America/Santiago's 2026-09-05 as its clocks skip midnight, going from 23:59:59 to 01:00", () => {
    const player = { ...REGISTERED_PLAYER, timeZone: "America/Santiago" };
    const end = endOfLocalDate(player, "2026-09-05");

    expect(end).toEqual(new Date("2026-09-06T04:00:00.000Z"));
    expect(
      calendarDateIn("America/Santiago", new Date(end.getTime() - 1)),
    ).toBe("2026-09-05");
    expect(calendarDateIn("America/Santiago", end)).toBe("2026-09-06");
  });

  it("ends a date at midnight UTC for a guest whose browser hasn't reported a time zone", () => {
    const guest = { ...GUEST, timeZone: "" };

    expect(endOfLocalDate(guest, "2026-10-23")).toEqual(
      new Date("2026-10-24T00:00:00.000Z"),
    );
  });

  it.each(["Garbage/Zone", "-08:00"])(
    "ends a date at midnight UTC for a registered player with the bogus time zone %s",
    (timeZone) => {
      const player = { ...REGISTERED_PLAYER, timeZone };

      expect(endOfLocalDate(player, "2026-10-23")).toEqual(
        new Date("2026-10-24T00:00:00.000Z"),
      );
    },
  );
});
