import { expect, test } from "vitest";
import { eventSlot } from "./clubTime.js";
import { availableOn } from "./equipmentAvailability.js";

const occupancy = {
  eventId: "night",
  eventName: "Night",
  startsAt: "2027-03-12T22:00:00",
  endsAt: "2027-03-13T05:00:00",
  quantity: 2,
  eventStatus: "CONFIRMED",
};
const speaker = { quantity: 3, status: "AVAILABLE", occupancies: [occupancy] };

function free(date, startTime, endTime, excludeEventId) {
  return availableOn(speaker, eventSlot({ date, startTime, endTime }), excludeEventId);
}

test("equipment is taken until the night really ends", () => {
  expect(free("2027-03-13", "03:00", "08:00")).toBe(1);
  expect(free("2027-03-13", "05:00", "08:00")).toBe(3);
  expect(free("2027-03-13", "22:00", "05:00")).toBe(3);
});

test("equipment is not shared by two events of the same date", () => {
  expect(free("2027-03-12", "14:00", "18:00")).toBe(1);
});

test("the event being edited does not block itself", () => {
  expect(free("2027-03-12", "22:00", "05:00", "night")).toBe(3);
});
