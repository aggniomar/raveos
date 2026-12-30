import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { PEOPLE, answers, open, sent, signIn } from "../test/app.jsx";

const DECK = {
  id: "m1", name: "Pioneer DJM-900", category: "Mixers", quantity: 3, availableQuantity: 1, status: "IN_USE", description: "", imageUrl: "/uploads/deck.webp",
  occupancies: [{
    eventId: "e1", eventName: "Opening night", eventStatus: "CONFIRMED", quantity: 2, startsAt: "2027-01-15T22:00:00", endsAt: "2027-01-16T04:00:00",
  }],
};

const card = async (name) => (await screen.findByRole("heading", { level: 2, name })).closest("li");

test("staff see what is left and for which night, but cannot change it", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /equipment"] = [DECK];
  open("/equipment");

  const deck = await card("Pioneer DJM-900");
  expect(deck).toHaveTextContent("1 of 3 available today");
  expect(deck).toHaveTextContent("Opening night: 2, from 15 January 2027, 22:00 to 16 January 2027, 04:00");
  expect(within(deck).queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Add equipment" })).toBeNull();

  await userEvent.click(within(deck).getByRole("button", { name: "See the photo of Pioneer DJM-900" }));
  expect(within(screen.getByRole("dialog", { name: "Pioneer DJM-900" })).getByRole("img")).toHaveAttribute("src", "/uploads/deck.webp");
});

test("more available than owned is refused before it is sent", async () => {
  signIn(PEOPLE.MANAGER);
  answers["get /equipment"] = [DECK];
  answers["put /equipment/m1"] = DECK;
  open("/equipment");

  await userEvent.click(within(await card("Pioneer DJM-900")).getByRole("button", { name: "Edit" }));
  const available = screen.getByLabelText("Quantity available");
  await userEvent.clear(available);
  await userEvent.type(available, "4");
  await userEvent.click(screen.getByRole("button", { name: "Save the equipment" }));
  await vi.waitFor(() => expect(available).toHaveAccessibleDescription("Enter a number between 0 and the quantity owned"));
  expect(sent("put /equipment/m1")).toHaveLength(0);

  await userEvent.clear(available);
  await userEvent.type(available, "2");
  await userEvent.click(screen.getByRole("button", { name: "Save the equipment" }));
  expect(await screen.findByText("The equipment is saved.")).toBeInTheDocument();
  expect(sent("put /equipment/m1")).toEqual([expect.objectContaining({ quantity: 3, availableQuantity: 2 })]);
});

test("equipment that cannot be deleted stays, with the reason", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /equipment"] = [DECK];
  answers["delete /equipment/m1"] = { status: 503 };
  open("/equipment");

  await userEvent.click(within(await card("Pioneer DJM-900")).getByRole("button", { name: "Delete" }));
  await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete the equipment" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("The equipment could not be deleted");
  expect(await card("Pioneer DJM-900")).toBeInTheDocument();
});
