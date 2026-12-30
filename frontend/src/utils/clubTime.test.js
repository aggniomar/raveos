import { afterEach, expect, test, vi } from "vitest";
import { clubNow, eventSlot, formatNight, hasEnded } from "./clubTime.js";

afterEach(() => vi.useRealTimers());

const night = { date: "2027-03-12", startTime: "22:00:00", endTime: "05:00:00" };

test("an end before the start is the next day", () => {
  expect(eventSlot(night)).toEqual({
    date: "2027-03-12",
    startsAt: "2027-03-12T22:00",
    endsAt: "2027-03-13T05:00",
  });
});

test("an end after the start is the same day", () => {
  expect(eventSlot({ ...night, startTime: "14:00", endTime: "18:00" }).endsAt).toBe("2027-03-12T18:00");
});

test("the next day also works at the end of a year", () => {
  expect(eventSlot({ ...night, date: "2026-12-31" }).endsAt).toBe("2027-01-01T05:00");
});

test("a night has ended only at its real end", () => {
  expect(hasEnded(night, "2027-03-13T01:00")).toBe(false);
  expect(hasEnded(night, "2027-03-13T05:00")).toBe(true);
});

test("the club clock shows Morocco time", () => {
  vi.useFakeTimers({ now: new Date("2027-03-13T00:30:00Z") });

  expect(clubNow()).toBe("2027-03-13T00:30");
});

test("the start of a night is written with its day, in both languages", () => {
  expect(formatNight(night)).toBe("Friday 12 March, 22:00");
  expect(formatNight(night, "fr")).toBe("Vendredi 12 mars, 22:00");
});
