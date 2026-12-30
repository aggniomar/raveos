import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import { PEOPLE, answers, open, sent, signIn } from "../test/app.jsx";

const NOOR = { id: "a1", name: "Noor", stageName: "DJ Noor", genre: "Techno", bookingPrice: 2000, status: "AVAILABLE", userId: "9" };
const APPLICATION = {
  id: "p1", userName: "Nadia", userEmail: "nadia@test.local", stageName: "Nadya", genre: "House", bookingPrice: 1500,
  description: "Ten years behind the decks.", acceptedRules: true, status: "PENDING", createdAt: "2026-12-28T18:30:00Z",
};

const card = async (name) => (await screen.findByRole("heading", { level: 2, name })).closest("li");

test("a manager adds an artist, and an empty price is refused", async () => {
  signIn(PEOPLE.MANAGER);
  answers["get /artists"] = [NOOR];
  answers["post /artists"] = NOOR;
  open("/artists");

  expect(await card("DJ Noor")).toHaveTextContent("Has an account");
  await userEvent.click(screen.getByRole("button", { name: "New artist" }));
  const form = screen.getByRole("dialog", { name: "New artist" });
  await userEvent.type(within(form).getByLabelText("Name"), "Kaya");
  await userEvent.type(within(form).getByLabelText("Music style"), "House");
  await userEvent.click(within(form).getByRole("button", { name: "Save the artist" }));
  expect(await within(form).findByText("Enter a price, 0 or more")).toBeInTheDocument();
  expect(sent("post /artists")).toHaveLength(0);

  await userEvent.type(within(form).getByLabelText("Booking price (DH)"), "0");
  await userEvent.click(within(form).getByRole("button", { name: "Save the artist" }));
  await vi.waitFor(() => expect(sent("post /artists")).toEqual([
    expect.objectContaining({ name: "Kaya", genre: "House", bookingPrice: 0, stageName: null, email: null, imageUrl: null }),
  ]));
});

test("staff see the artists but cannot change them", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /artists"] = [NOOR];
  open("/artists");

  expect(within(await card("DJ Noor")).getAllByRole("button")).toHaveLength(1);
  expect(screen.queryByRole("button", { name: "New artist" })).toBeNull();
});

test("an application is accepted with a message", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /artist-applications"] = [APPLICATION];
  answers["post /artist-applications/p1/approve"] = { ...APPLICATION, status: "APPROVED" };
  open("/artist-applications");

  await userEvent.click(within(await card("Nadya")).getByRole("button", { name: /Read/ }));
  await userEvent.type(screen.getByLabelText("Message to this person (optional)"), "Welcome");
  await userEvent.click(screen.getByRole("button", { name: "Accept" }));

  expect(await screen.findByText("The application is accepted.")).toBeInTheDocument();
  expect(sent("post /artist-applications/p1/approve")).toEqual([{ message: "Welcome" }]);
  expect(screen.queryByRole("dialog", { name: "Nadya" })).toBeNull();
});

test("an application already answered elsewhere says so", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /artist-applications"] = [APPLICATION];
  answers["post /artist-applications/p1/decline"] = { status: 409, message: "This application has already been decided" };
  open("/artist-applications");

  await userEvent.click(within(await card("Nadya")).getByRole("button", { name: /Read/ }));
  await userEvent.click(screen.getByRole("button", { name: "Decline" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("already been decided");
});
