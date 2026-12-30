import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import fr from "../content/fr.json";
import api from "../services/api.js";
import { PEOPLE, answers, open, pageOf, sent, signIn } from "../test/app.jsx";

const WHATSAPP = "https://wa.me/212600000000?text=Bonjour";
const REQUEST = {
  id: "q1", reference: "RA-7K4P2M", status: "PENDING", customerName: "Sara", contactEmail: "sara@test.local",
  artistId: "a1", artistName: "DJ Noor", quotedPrice: 2000, eventType: "Party", eventDate: "2099-01-10",
  location: "Kenitra", description: "A private party for thirty friends.", whatsappUrl: WHATSAPP,
};

beforeEach(() => {
  answers["get /artists/available"] = [{ id: "a1", name: "Noor", stageName: "DJ Noor", bookingPrice: 2000 }];
  answers["post /artist-booking-requests"] = REQUEST;
});

async function fillForm() {
  signIn(PEOPLE.USER);
  open("/book-artist");
  await userEvent.click(await screen.findByRole("button", { name: "Request this artist: DJ Noor" }));
  await userEvent.type(screen.getByLabelText("Type of event"), "Party");
  await userEvent.type(screen.getByLabelText("Date"), "2099-01-10");
  await userEvent.type(screen.getByLabelText("Place"), "Kenitra");
  await userEvent.type(screen.getByLabelText("Describe your event"), REQUEST.description);
}

const sendButton = () => screen.getByRole("button", { name: "Send the request" });

test("the request is saved, then a button opens WhatsApp", async () => {
  await fillForm();
  await userEvent.click(sendButton());

  const saved = await screen.findByRole("region", { name: "Your request is saved" });
  expect(saved).toHaveTextContent("RA-7K4P2M");
  const link = within(saved).getByRole("link", { name: "Open WhatsApp" });
  expect(link).toHaveAttribute("href", WHATSAPP);
  expect(link).toHaveAttribute("rel", "noopener noreferrer");
  expect(sent("post /artist-booking-requests")).toEqual([expect.objectContaining({
    artistId: "a1", eventDate: "2099-01-10", location: "Kenitra", contactEmail: "sara@test.local",
  })]);
});

test("without a number the request is saved and there is no WhatsApp button", async () => {
  answers["post /artist-booking-requests"] = { ...REQUEST, whatsappUrl: null };
  await fillForm();
  await userEvent.click(sendButton());

  expect(await screen.findByText("RA-7K4P2M")).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
});

test("a double click sends one request", async () => {
  await fillForm();
  await userEvent.dblClick(sendButton());

  await screen.findByText("RA-7K4P2M");
  expect(sent("post /artist-booking-requests")).toHaveLength(1);
});

test("a refused request keeps the form", async () => {
  answers["post /artist-booking-requests"] = { status: 429, message: "Too many attempts. Please try again later." };
  await fillForm();
  await userEvent.click(sendButton());

  expect(await screen.findByText(/Too many attempts/)).toBeInTheDocument();
  expect(screen.getByLabelText("Place")).toHaveValue("Kenitra");
  await vi.waitFor(() => expect(sendButton()).toBeEnabled());
});

test("a waiting request can open WhatsApp again, a decided one cannot", async () => {
  signIn(PEOPLE.USER);
  answers["get /artist-booking-requests/mine"] = [
    REQUEST,
    { ...REQUEST, id: "q2", reference: "RA-ABCDEF", status: "CONFIRMED", whatsappUrl: null },
  ];
  open("/book-artist");

  const waiting = (await screen.findByText("RA-7K4P2M")).closest("li");
  expect(within(waiting).getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", WHATSAPP);
  const decided = screen.getByText("RA-ABCDEF").closest("li");
  expect(within(decided).queryByRole("link")).toBeNull();
});

test("an incomplete request is not sent and says what is missing", async () => {
  signIn(PEOPLE.USER);
  localStorage.setItem("raveos_language", "fr");
  open("/book-artist");
  await userEvent.click(await screen.findByRole("button", { name: /Demander cet artiste/ }));
  await userEvent.click(screen.getByRole("button", { name: fr.artists.send }));

  for (const text of [fr.artists.eventTypeError, fr.artists.dateError, fr.artists.placeError, fr.artists.descriptionError]) {
    expect(await screen.findByText(text)).toBeInTheDocument();
  }
  expect(sent("post /artist-booking-requests")).toHaveLength(0);
});

test("closing the request goes back to the button of the artist", async () => {
  signIn(PEOPLE.USER);
  open("/book-artist");
  await userEvent.click(await screen.findByRole("button", { name: /^Request this artist/ }));
  expect(screen.getByRole("heading", { name: "Request DJ Noor" })).toHaveFocus();
  await userEvent.click(screen.getByRole("button", { name: "Close" }));

  expect(screen.queryByLabelText("Place")).toBeNull();
  expect(screen.getByRole("button", { name: /^Request this artist/ })).toHaveFocus();
});

test("artists that cannot be loaded do not hide the requests", async () => {
  signIn(PEOPLE.USER);
  answers["get /artists/available"] = { status: 503 };
  answers["get /artist-booking-requests/mine"] = [REQUEST];
  open("/book-artist");

  expect(await screen.findByText("The artists could not be loaded.")).toBeInTheDocument();
  expect(await screen.findByText("RA-7K4P2M")).toBeInTheDocument();
});

// The artist's own profile

const NOOR = { id: "4", name: "Noor", email: "noor@test.local", role: "ARTIST" };
const PROFILE = {
  id: "a1", stageName: "DJ Noor", genre: "Techno", phone: "", description: "", imageUrl: "", bookingPrice: 0, status: "AVAILABLE",
};

test("an artist changes the profile, and a price of 0 stays 0", async () => {
  signIn(NOOR);
  answers["get /artists/me"] = PROFILE;
  answers["put /artists/me"] = { ...PROFILE, genre: "House", status: "UNAVAILABLE" };
  open("/book-artist");

  const genre = await screen.findByLabelText("Genre");
  await userEvent.clear(genre);
  await userEvent.type(genre, "House");
  await userEvent.selectOptions(screen.getByLabelText("Availability"), "UNAVAILABLE");
  await userEvent.click(screen.getByRole("button", { name: "Save my profile" }));

  expect(await screen.findByText(/Visitors do not see you/)).toBeInTheDocument();
  expect(sent("put /artists/me")).toEqual([{
    stageName: "DJ Noor", genre: "House", phone: "", description: "", imageUrl: "", bookingPrice: 0, status: "UNAVAILABLE",
  }]);
  expect(screen.getByRole("link", { name: "This is your profile" })).toHaveAttribute("href", "#my-profile");
});

test("an artist without a profile publishes one, with a price", async () => {
  signIn(NOOR);
  answers["get /artists/me"] = { status: 404, message: "No artist profile is linked to your account" };
  answers["post /artists/me"] = PROFILE;
  open("/book-artist");

  await userEvent.type(await screen.findByLabelText("Stage name"), "DJ Noor");
  await userEvent.type(screen.getByLabelText("Genre"), "Techno");
  await userEvent.click(screen.getByRole("button", { name: "Publish my profile" }));
  expect(await screen.findByText("Enter a price")).toBeInTheDocument();
  await userEvent.type(screen.getByLabelText("Starting price (DH)"), "1500");
  await userEvent.click(screen.getByRole("button", { name: "Publish my profile" }));

  await vi.waitFor(() => expect(sent("post /artists/me")).toEqual([expect.objectContaining({ bookingPrice: 1500 })]));
});

test("deleting the profile asks first", async () => {
  signIn(NOOR);
  answers["get /artists/me"] = PROFILE;
  open("/book-artist");

  await userEvent.click(await screen.findByRole("button", { name: "Delete my profile" }));
  const question = await screen.findByRole("alertdialog");
  expect(within(question).getByRole("button", { name: "Cancel" })).toHaveFocus();
  await userEvent.keyboard("{Escape}");
  expect(sent("delete /artists/me")).toHaveLength(0);

  await userEvent.click(screen.getByRole("button", { name: "Delete my profile" }));
  await userEvent.click(within(await screen.findByRole("alertdialog")).getByRole("button", { name: "Delete my profile" }));
  expect(await screen.findByText("Your profile is deleted.")).toBeInTheDocument();
  expect(sent("delete /artists/me")).toHaveLength(1);
});

test("a photo is sent and shown before the profile is saved", async () => {
  signIn(NOOR);
  answers["get /artists/me"] = PROFILE;
  answers["post /uploads"] = { url: "/uploads/new.webp" };
  api.defaults.adapter.mockClear();
  open("/book-artist");

  await screen.findByLabelText("Stage name");
  const file = new File(["x"], "me.png", { type: "image/png" });
  await userEvent.upload(document.querySelector("input[type=file]"), file);

  await vi.waitFor(() => expect(document.querySelector(".photo-preview")).toHaveAttribute("src", "/uploads/new.webp"));
  await userEvent.click(screen.getByRole("button", { name: "Remove the photo" }));
  expect(document.querySelector(".photo-preview")).toBeNull();
});

test("staff find the reference of the message in the list", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /artist-booking-requests"] = pageOf([{ ...REQUEST, whatsappUrl: null }]);
  open("/bookings");

  expect((await screen.findByText("RA-7K4P2M")).closest("tr")).toHaveTextContent("DJ Noor");
});
