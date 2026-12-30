import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { PEOPLE, answers, lastParams, open, sent, signIn } from "../test/app.jsx";
import { clubToday } from "../utils/clubTime.js";

const NIGHT = {
  id: "e1", name: "Opening", date: clubToday(), startTime: "22:00:00", endTime: "05:00:00", status: "CONFIRMED",
  location: "Kenitra", capacity: 200, enrolled: 7, expectedAttendance: 100, actualAttendance: 0, standardPrice: 150,
  equipment: [{ equipmentId: "m1", name: "Mixer", quantity: 2 }],
};
const MIXER = {
  id: "m1", name: "Mixer", category: "Mixers", quantity: 4, availableQuantity: 2, status: "AVAILABLE",
  occupancies: [{ eventId: "e1", eventName: "Opening", eventStatus: "CONFIRMED", quantity: 2, startsAt: `${clubToday()}T22:00:00`, endsAt: `${clubToday()}T23:00:00` }],
};
const BROKEN = { id: "m2", name: "Old speaker", category: "Speakers", quantity: 1, availableQuantity: 0, status: "MAINTENANCE", occupancies: [] };

beforeEach(() => {
  answers["get /events"] = [NIGHT];
  answers["get /equipment"] = [MIXER, BROKEN];
  answers["put /events/e1"] = NIGHT;
});

const row = async () => (await screen.findByRole("heading", { name: "Opening" })).closest("li");

test("staff read the nights but cannot change them", async () => {
  signIn(PEOPLE.STAFF);
  open("/events");

  const night = await row();
  expect(night).toHaveTextContent("7 / 200");
  expect(within(night).getAllByRole("button")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "New night" })).toBeNull();
  await userEvent.click(within(night).getByRole("button", { name: "View" }));
  expect(screen.getByRole("dialog", { name: "Opening" })).toHaveTextContent("2 x Mixer");
});

test("the equipment of a night counts only what is free on its date", async () => {
  signIn(PEOPLE.MANAGER);
  open("/events");
  await userEvent.click(within(await row()).getByRole("button", { name: "Edit" }));

  const mixer = await screen.findByRole("checkbox", { name: /Mixer/ });
  expect(mixer).toBeChecked();
  expect(screen.getByRole("checkbox", { name: /Old speaker/ })).toBeDisabled();
  await userEvent.selectOptions(screen.getByLabelText("Quantity of Mixer"), "4");
  await userEvent.click(screen.getByRole("button", { name: "Save the night" }));
  await vi.waitFor(() => expect(sent("put /events/e1")[0].equipment).toEqual([{ equipmentId: "m1", quantity: 4 }]));
});

test("a refused change is explained in the form, which stays open", async () => {
  signIn(PEOPLE.ADMIN);
  answers["put /events/e1"] = { status: 409, message: "Event capacity cannot be lower than the seats already taken (7)" };
  open("/events");
  await userEvent.click(within(await row()).getByRole("button", { name: "Edit" }));
  await userEvent.click(screen.getByRole("button", { name: "Save the night" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("already taken (7)");
  expect(screen.getByRole("dialog", { name: "Edit the night" })).toBeInTheDocument();
});

test("the nights are searched on the server", async () => {
  signIn(PEOPLE.STAFF);
  open("/events");
  await row();
  await userEvent.selectOptions(screen.getByLabelText("Status"), "PLANNED");
  await vi.waitFor(() => expect(lastParams("/events")).toBeUndefined());
  expect(await row()).toBeInTheDocument();
});

test("the calendar shows the nights of the month, without the cancelled ones", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /events"] = [NIGHT, { ...NIGHT, id: "e2", name: "Called off", status: "CANCELLED" }];
  open("/calendar");

  await userEvent.click(await screen.findByRole("button", { name: "22:00 Opening" }));
  expect(screen.getByRole("dialog", { name: "Opening" })).toHaveTextContent("Kenitra");
  expect(screen.queryByText(/Called off/)).toBeNull();
  await userEvent.click(screen.getByRole("button", { name: "Close" }));
  await userEvent.click(screen.getByRole("button", { name: "Next" }));
  expect(screen.getByText("No nights planned this month.")).toBeInTheDocument();
});
