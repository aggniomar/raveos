import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import fr from "../content/fr.json";
import api from "../services/api.js";
import { PEOPLE, answers, lastParams, open, pageOf, sent, signIn } from "../test/app.jsx";

const NIGHT = {
  id: "e1", name: "Night", date: "2099-01-10", startTime: "22:00:00", endTime: "05:00:00", status: "CONFIRMED",
  location: "Kenitra", standardPrice: 150, vipPrice: 0, soldOut: false,
};
const WHATSAPP = "https://wa.me/212600000000?text=Bonjour";
const RECEIPT = {
  reference: "RC-7K4P2M", status: "PENDING", eventName: "Night", date: "2099-01-10", startTime: "22:00:00",
  location: "Kenitra", ticketType: "STANDARD", quantity: 2, unitPrice: 150, total: 300, name: "Sara",
  expiresAt: "2099-01-09T12:00:00Z", whatsappUrl: WHATSAPP,
};
const RESERVATION = {
  id: "r1", reference: "RC-7K4P2M", status: "PENDING", eventId: "e1", eventName: "Night", eventDate: "2099-01-10",
  ticketType: "STANDARD", quantity: 4, admitted: 0, total: 600, name: "Sara", phone: "+212612345678",
  createdAt: "2099-01-08T12:00:00Z", expiresAt: "2099-01-09T12:00:00Z",
};

let whatsApp;

beforeEach(() => {
  whatsApp = { opener: window };
  vi.spyOn(window, "open").mockImplementation(() => whatsApp);
  answers["get /events/public"] = [NIGHT];
  answers["get /events/public/e1"] = NIGHT;
  answers["post /reservations"] = RECEIPT;
});

async function fillForm() {
  await userEvent.click(await screen.findByRole("radio", { name: /Standard/ }));
  await userEvent.selectOptions(screen.getByLabelText("Number of tickets"), "2");
  await userEvent.type(screen.getByLabelText("Name"), "Sara");
  await userEvent.type(screen.getByLabelText("Phone"), "0612345678");
  await userEvent.click(screen.getByRole("checkbox", { name: /privacy policy/i }));
  await userEvent.click(screen.getByRole("button", { name: "See the summary" }));
}

const confirmButton = () => screen.findByRole("button", { name: "Confirm on WhatsApp" });

test("a visitor goes from the list to the form and sees the total", async () => {
  open("/join-party");
  await userEvent.click(await screen.findByRole("link", { name: "Reserve: Night" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Night" })).toBeInTheDocument();
  expect(screen.getByRole("radio", { name: /Standard.*150 DH/ })).toBeChecked();
  expect(screen.queryByRole("radio", { name: /Early bird/ })).toBeNull();
  await userEvent.click(screen.getByRole("radio", { name: /VIP.*Free/ }));
  await userEvent.selectOptions(screen.getByLabelText("Number of tickets"), "3");
  const night = screen.getByRole("complementary", { name: "Night" });
  expect(night).toHaveTextContent("3 x VIP");
  expect(night).toHaveTextContent("0 DH");
});

test("a link can choose the type of ticket", async () => {
  open("/reserve/e1?type=VIP");

  expect(await screen.findByRole("radio", { name: /VIP/ })).toBeChecked();
});

test("a night can be read and reserved in French", async () => {
  localStorage.setItem("raveos_language", "fr");
  open("/reserve/e1");

  expect(await screen.findByText("Samedi 10 janvier, 22:00")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: fr.reserve.toSummary }));
  expect(screen.getByText(fr.reserve.nameError)).toBeInTheDocument();
  expect(screen.getByLabelText(fr.reserve.phone)).toBeInvalid();
});

test("a night that cannot be loaded can be tried again, an unknown one cannot", async () => {
  answers["get /events/public/e1"] = { status: 503 };
  open("/reserve/e1");
  expect(await screen.findByRole("alert")).toHaveTextContent("This night could not be loaded.");
  answers["get /events/public/e1"] = NIGHT;
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByLabelText("Name")).toBeInTheDocument();
});

test("an unknown night leads to the others", async () => {
  answers["get /events/public/e1"] = { status: 404, message: "Event not found" };
  open("/reserve/e1");

  expect(await screen.findByRole("alert")).toHaveTextContent("Event not found");
  expect(screen.queryByRole("button", { name: "Try again" })).toBeNull();
  expect(screen.getByRole("link", { name: "See the nights" })).toHaveAttribute("href", "/join-party");
});

test("a visitor reserves, WhatsApp opens and the reference stays", async () => {
  open("/reserve/e1");
  await fillForm();

  const summary = await screen.findByRole("region", { name: "Summary" });
  for (const text of ["Night", "Kenitra", "2 x Standard", "300 DH", "Sara"]) {
    expect(summary).toHaveTextContent(text);
  }
  expect(sent("post /reservations")).toHaveLength(0);
  await userEvent.click(await confirmButton());

  expect(await screen.findByText("RC-7K4P2M")).toBeInTheDocument();
  expect(window.open).toHaveBeenCalledWith(WHATSAPP, "_blank");
  expect(whatsApp.opener).toBeNull();
  expect(screen.getByRole("link", { name: "Open WhatsApp again" })).toHaveAttribute("href", WHATSAPP);
  const [request] = sent("post /reservations");
  expect(request).toMatchObject({
    eventId: "e1", ticketType: "STANDARD", quantity: 2, name: "Sara", phone: "0612345678", privacyAccepted: true,
  });
  expect(request.requestKey).toMatch(/^[a-z0-9-]{16,64}$/);
  expect(request).not.toHaveProperty("total");
});

test("nothing is sent before the privacy policy is accepted", async () => {
  open("/reserve/e1");
  await userEvent.type(await screen.findByLabelText("Name"), "Sara");
  await userEvent.type(screen.getByLabelText("Phone"), "0612345678");
  await userEvent.click(screen.getByRole("button", { name: "See the summary" }));

  expect(await screen.findByText("Accept the privacy policy to continue")).toBeInTheDocument();
  expect(screen.queryByRole("region", { name: "Summary" })).toBeNull();
});

test("a blocked WhatsApp window leaves a button", async () => {
  whatsApp = null;
  open("/reserve/e1");
  await fillForm();
  await userEvent.click(await confirmButton());

  expect(await screen.findByText(/did not open/)).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Open WhatsApp" })).toHaveAttribute("href", WHATSAPP);
});

test("without a number the reservation is saved and there is no WhatsApp button", async () => {
  answers["post /reservations"] = { ...RECEIPT, whatsappUrl: null };
  open("/reserve/e1");
  await fillForm();
  await userEvent.click(await confirmButton());

  expect(await screen.findByText("RC-7K4P2M")).toBeInTheDocument();
  expect(window.open).not.toHaveBeenCalled();
  expect(screen.queryByRole("link", { name: /WhatsApp/ })).toBeNull();
});

test("a double click sends one request", async () => {
  open("/reserve/e1");
  await fillForm();
  await userEvent.dblClick(await confirmButton());

  await screen.findByText("RC-7K4P2M");
  expect(sent("post /reservations")).toHaveLength(1);
});

test("trying again keeps the same key, another order gets a new one", async () => {
  answers["post /reservations"] = { status: 409, message: "There are not enough seats left" };
  open("/reserve/e1");
  await fillForm();
  await userEvent.click(await confirmButton());
  expect(await screen.findByRole("alert")).toHaveTextContent("There are not enough seats left");
  await userEvent.click(await confirmButton());
  await vi.waitFor(() => expect(sent("post /reservations")).toHaveLength(2));

  await userEvent.click(await screen.findByRole("button", { name: "Change" }));
  expect(screen.getByLabelText("Name")).toHaveValue("Sara");
  await userEvent.selectOptions(screen.getByLabelText("Number of tickets"), "1");
  await userEvent.click(screen.getByRole("button", { name: "See the summary" }));
  await userEvent.click(await confirmButton());

  await vi.waitFor(() => expect(sent("post /reservations")).toHaveLength(3));
  const keys = sent("post /reservations").map((request) => request.requestKey);
  expect(keys[1]).toBe(keys[0]);
  expect(keys[2]).not.toBe(keys[0]);
});

test("the reference is still there after the page is loaded again", async () => {
  sessionStorage.setItem("raveos_reservation", JSON.stringify(RECEIPT));
  open("/reservation");

  expect(await screen.findByText("RC-7K4P2M")).toBeInTheDocument();
  expect(screen.getByText(/9 January 2099.*12:00/)).toBeInTheDocument();
});

test("the saved reservation is also in French", async () => {
  localStorage.setItem("raveos_language", "fr");
  sessionStorage.setItem("raveos_reservation", JSON.stringify(RECEIPT));
  open("/reservation");

  expect(await screen.findByRole("heading", { name: fr.saved.title })).toBeInTheDocument();
  expect(screen.getByText("10 janvier 2099, 22:00")).toBeInTheDocument();
  expect(screen.getByRole("link", { name: fr.saved.openWhatsappAgain })).toHaveAttribute("href", WHATSAPP);
});

test("the reservation page without a reservation leads to the events", async () => {
  open("/reservation");

  expect(await screen.findByRole("link", { name: "See the nights" })).toHaveAttribute("href", "/join-party");
});

test.each([
  ["sold out", { soldOut: true }, "This night is sold out."],
  ["without prices", { standardPrice: null, vipPrice: null }, "Tickets are not on sale yet."],
  ["over", { date: "2020-01-10" }, "This night is over."],
])("an event that is %s has no form", async (_, change, text) => {
  answers["get /events/public/e1"] = { ...NIGHT, ...change };
  open("/reserve/e1");

  expect(await screen.findByText(text)).toBeInTheDocument();
  expect(screen.queryByLabelText("Name")).toBeNull();
});

// The team

test("staff see the pending reservations first and confirm one", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /reservations"] = pageOf([RESERVATION]);
  answers["post /reservations/r1/confirm"] = { ...RESERVATION, status: "VALID" };
  open("/reservations");

  const row = (await screen.findByText("RC-7K4P2M")).closest("li");
  expect(row).toHaveTextContent("+212612345678");
  expect(row).toHaveTextContent("4 x Standard");
  expect(lastParams("/reservations")).toMatchObject({ status: "PENDING", page: 0 });
  expect(within(row).queryByRole("button", { name: "Admit" })).toBeNull();
  await userEvent.click(within(row).getByRole("button", { name: "Confirm" }));

  await vi.waitFor(() => expect(sent("post /reservations/r1/confirm")).toHaveLength(1));
});

test("searching a reference looks in every status", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /reservations"] = pageOf([]);
  open("/reservations");

  await userEvent.type(await screen.findByLabelText("Search"), "7K4P2M{Enter}");

  await vi.waitFor(() => expect(lastParams("/reservations")).toMatchObject({ q: "7K4P2M" }));
  expect(lastParams("/reservations").status).toBeUndefined();
});

test("a group is admitted in two parts", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /reservations"] = pageOf([{ ...RESERVATION, status: "VALID", admitted: 1, expiresAt: null }]);
  answers["post /reservations/r1/admit"] = { ...RESERVATION, status: "VALID", admitted: 3 };
  open("/reservations");

  const row = (await screen.findByText("RC-7K4P2M")).closest("li");
  expect(row).toHaveTextContent("1 of 4 inside");
  expect(within(row).queryByRole("button", { name: "Cancel" })).toBeNull();
  await userEvent.click(within(row).getByRole("button", { name: "Admit" }));
  const people = await screen.findByLabelText("People coming in now");
  expect(within(people).getAllByRole("option")).toHaveLength(3);
  expect(people).toHaveValue("3");
  await userEvent.selectOptions(people, "2");
  await userEvent.click(screen.getByRole("button", { name: "Let in" }));

  await vi.waitFor(() => expect(sent("post /reservations/r1/admit")).toEqual([{ people: 2, alreadyAdmitted: 1 }]));
});

test("when another door was faster, the list is read again", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /reservations"] = pageOf([{ ...RESERVATION, status: "VALID", expiresAt: null }]);
  answers["post /reservations/r1/admit"] = { status: 409, message: "Already inside: 4 of 4" };
  open("/reservations");
  await userEvent.click(await screen.findByRole("button", { name: "Admit" }));
  api.defaults.adapter.mockClear();
  await userEvent.click(await screen.findByRole("button", { name: "Let in" }));

  expect(await screen.findByText("Already inside: 4 of 4")).toBeInTheDocument();
  await vi.waitFor(() => expect(lastParams("/reservations")).toBeDefined());
});

test("a customer cannot open the reservations of the team", async () => {
  signIn(PEOPLE.USER);
  open("/reservations");

  expect(await screen.findByRole("heading", { level: 1 })).not.toHaveTextContent("Reservations");
  expect(lastParams("/reservations")).toBeUndefined();
});

test("the tickets page sends reservations to their own page", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /events"] = [NIGHT];
  answers["get /tickets/stats"] = { total: 4, valid: 0, used: 0, revenue: 0 };
  answers["get /tickets"] = pageOf([{
    id: "r1", eventId: "e1", customerName: "Sara", customerPhone: "+212612345678", reference: "RC-7K4P2M",
    ticketType: "STANDARD", quantity: 4, price: 600, status: "PENDING",
  }]);
  open("/tickets");

  expect(await screen.findByRole("link", { name: "RC-7K4P2M" })).toHaveAttribute("href", "/reservations?q=RC-7K4P2M");
  expect(screen.getByText("4 x Standard")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Edit" })).toBeNull();
  expect(screen.queryByRole("button", { name: "Cancel" })).toBeNull();
});

test("the list of reservations says when it is empty and can be loaded again after an error", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /reservations"] = { status: 503 };
  open("/reservations");
  expect(await screen.findByRole("alert")).toHaveTextContent("This list could not be loaded.");

  answers["get /reservations"] = pageOf([]);
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByText("No reservation is waiting.")).toBeInTheDocument();
});

test("the team works in French", async () => {
  localStorage.setItem("raveos_language", "fr");
  signIn(PEOPLE.STAFF);
  answers["get /reservations"] = pageOf([{ ...RESERVATION, status: "VALID", admitted: 1, expiresAt: null }]);
  open("/reservations");

  const row = (await screen.findByText("RC-7K4P2M")).closest("li");
  expect(row).toHaveTextContent("Confirmée");
  expect(row).toHaveTextContent("1 sur 4 à l’intérieur");
  expect(within(row).getByRole("button", { name: "Faire entrer" })).toBeInTheDocument();
});
