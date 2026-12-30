import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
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
  await userEvent.click(await screen.findByRole("button", { name: "Request booking" }));
  await userEvent.type(screen.getByLabelText("Type of event"), "Party");
  await userEvent.type(screen.getByLabelText("Event date"), "2099-01-10");
  await userEvent.type(screen.getByLabelText("Location"), "Kenitra");
  await userEvent.type(screen.getByLabelText("Describe your event and expectations"), REQUEST.description);
}

const sendButton = () => screen.getByRole("button", { name: "Send booking request" });

test("the request is saved, then a button opens WhatsApp", async () => {
  await fillForm();
  await userEvent.click(sendButton());

  const saved = await screen.findByRole("dialog", { name: "Your request is saved" });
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
  expect(screen.getByLabelText("Location")).toHaveValue("Kenitra");
  await vi.waitFor(() => expect(sendButton()).toBeEnabled());
});

test("a waiting request can open WhatsApp again, a decided one cannot", async () => {
  signIn(PEOPLE.USER);
  answers["get /artist-booking-requests/mine"] = [
    REQUEST,
    { ...REQUEST, id: "q2", reference: "RA-ABCDEF", status: "CONFIRMED", whatsappUrl: null },
  ];
  open("/book-artist");

  const waiting = (await screen.findByText("RA-7K4P2M")).closest("article");
  expect(within(waiting).getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", WHATSAPP);
  const decided = screen.getByText("RA-ABCDEF").closest("article");
  expect(within(decided).queryByRole("link")).toBeNull();
});

test("staff find the reference of the message in the list", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /artist-booking-requests"] = pageOf([{ ...REQUEST, whatsappUrl: null }]);
  open("/bookings");

  expect((await screen.findByText("RA-7K4P2M")).closest("tr")).toHaveTextContent("DJ Noor");
});
