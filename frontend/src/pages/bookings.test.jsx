import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import { PEOPLE, answers, open, pageOf, sent, signIn } from "../test/app.jsx";

const NIGHT = { id: "e1", name: "Opening night", date: "2027-01-15", startTime: "22:00:00", endTime: "04:00:00", location: "Marrakech" };
const NOOR = { id: "a1", name: "Noor", stageName: "DJ Noor", bookingPrice: 2000 };
const BOOKING = {
  id: "b1", eventId: "e1", artistId: "a1", event: NIGHT, artist: NOOR, bookingDate: "2027-01-15", status: "CONFIRMED", amount: 2000, notes: "Late set",
};
const REQUEST = {
  id: "q1", reference: "RA-7K4P2M", customerName: "Sara", contactEmail: "sara@test.local", artistName: "DJ Noor", eventType: "Wedding",
  eventDate: "2027-02-01", location: "Rabat", expectedGuests: 80, quotedPrice: 2000, description: "Two hours after dinner.", status: "PENDING",
};
const ARTIST = { id: "4", name: "Noor", email: "noor@test.local", role: "ARTIST" };

// The title of a line, not the same name in a filter.
const row = async (text) => (await screen.findByText(text, { selector: "strong" })).closest("tr");

beforeEach(() => {
  answers["get /artist-booking-requests"] = pageOf([REQUEST]);
  answers["get /artist-booking-requests/inbox"] = pageOf([REQUEST]);
  answers["get /bookings"] = [BOOKING];
  answers["get /events"] = [NIGHT];
  answers["get /artists"] = [NOOR];
});

test("a new booking takes the date of the night and the price of the artist", async () => {
  signIn(PEOPLE.STAFF);
  answers["post /bookings"] = BOOKING;
  open("/bookings");
  await row("Opening night");

  await userEvent.click(screen.getByRole("button", { name: "New booking" }));
  const form = within(screen.getByRole("dialog", { name: "New booking" }));
  await userEvent.click(form.getByRole("button", { name: "Save the booking" }));
  await vi.waitFor(() => expect(form.getByLabelText("Night")).toHaveAccessibleDescription("Choose a night"));
  expect(sent("post /bookings")).toHaveLength(0);

  await userEvent.selectOptions(form.getByLabelText("Night"), "e1");
  await userEvent.selectOptions(form.getByLabelText("Artist"), "a1");
  expect(form.getByLabelText("Date")).toHaveValue("2027-01-15");
  expect(form.getByLabelText("Amount (DH)")).toHaveValue(2000);
  await userEvent.selectOptions(form.getByLabelText("Artist"), "");
  await userEvent.click(form.getByRole("button", { name: "Save the booking" }));

  await vi.waitFor(() => expect(sent("post /bookings")).toEqual([
    expect.objectContaining({ eventId: "e1", artistId: null, bookingDate: "2027-01-15", amount: 0, status: "PENDING" }),
  ]));
});

test("a refused cancellation says so in the page", async () => {
  signIn(PEOPLE.STAFF);
  answers["post /bookings/b1/cancel"] = { status: 503 };
  open("/bookings");

  await userEvent.click(within(await row("Opening night")).getByRole("button", { name: "Cancel" }));
  await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Cancel the booking" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("The booking could not be cancelled");
});

test("the search finds a booking by its notes", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /bookings"] = [BOOKING, { ...BOOKING, id: "b2", event: { ...NIGHT, name: "Closing night" }, notes: "" }];
  open("/bookings?q=late");

  expect(await row("Opening night")).toBeInTheDocument();
  expect(screen.queryByText("Closing night", { selector: "strong" })).toBeNull();
});

test("staff confirm a request with a message", async () => {
  signIn(PEOPLE.STAFF);
  answers["post /artist-booking-requests/q1/confirm"] = { ...REQUEST, status: "CONFIRMED" };
  open("/bookings");

  await userEvent.click(within(await row("Sara")).getByRole("button", { name: "Confirm" }));
  const dialog = within(screen.getByRole("dialog", { name: "Confirm this request" }));
  expect(dialog.getByText("sara@test.local")).toBeInTheDocument();
  await userEvent.type(dialog.getByLabelText("Message to the customer (optional)"), "See you there");
  await userEvent.click(dialog.getByRole("button", { name: "Confirm the request" }));

  expect(await screen.findByText("The request is confirmed.")).toBeInTheDocument();
  expect(sent("post /artist-booking-requests/q1/confirm")).toEqual([{ message: "See you there" }]);
});

test("an artist sees only the requests, and cannot delete a confirmed one", async () => {
  signIn(ARTIST);
  answers["get /artist-booking-requests/inbox"] = pageOf([{ ...REQUEST, status: "CONFIRMED" }]);
  open("/bookings");

  const request = within(await row("Sara"));
  expect(request.getByRole("button", { name: "Change the reply" })).toBeInTheDocument();
  expect(request.queryByRole("button", { name: "Delete" })).toBeNull();
  expect(screen.queryByRole("button", { name: "New booking" })).toBeNull();
  expect(sent("get /bookings")).toHaveLength(0);
  expect(screen.getByRole("link", { name: "My artist profile" })).toHaveAttribute("href", "/book-artist#my-profile");
});

test("an artist without a profile is told to publish one, and the link goes to its form", async () => {
  signIn(ARTIST);
  answers["get /artist-booking-requests/inbox"] = { status: 404, message: "No artist profile is linked to your account" };
  answers["get /artists/me"] = { status: 404, message: "No artist profile is linked to your account" };
  const shown = vi.fn();
  Element.prototype.scrollIntoView = function scrollIntoView() { shown(this.id); };
  open("/bookings");

  expect(await screen.findByText("Publish your artist profile to receive requests.")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();

  window.scrollTo.mockClear();
  await userEvent.click(screen.getByRole("link", { name: "My artist profile" }));
  await vi.waitFor(() => expect(shown).toHaveBeenCalledWith("my-profile"));
  expect(window.scrollTo).not.toHaveBeenCalled();
  delete Element.prototype.scrollIntoView;
});
