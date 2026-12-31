import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test, vi } from "vitest";
import api from "../services/api.js";
import { PEOPLE, answers, lastParams, open, pageOf, signIn, sent } from "../test/app.jsx";

test("a visitor who opens the back office is sent to the login page", async () => {
  open("/events");

  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
});

test("a visitor can read the privacy policy", async () => {
  open("/privacy");

  expect(await screen.findByRole("heading", { level: 1, name: "Privacy policy" })).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: "WhatsApp" })).toBeInTheDocument();
  expect(screen.getByText(/kept by Cloudinary/)).toBeInTheDocument();
});

test("an address with a part of the privacy policy opens at that part", async () => {
  const shown = vi.fn();
  Element.prototype.scrollIntoView = function scrollIntoView() { shown(this.id); };
  open("/privacy#rights");

  await vi.waitFor(() => expect(shown).toHaveBeenCalledWith("rights"));
  delete Element.prototype.scrollIntoView;
});

test("a customer cannot open the back office", async () => {
  signIn(PEOPLE.USER);
  open("/events");

  expect(await screen.findByRole("heading", { level: 1 })).not.toHaveTextContent("Nights");
  expect(api.defaults.adapter).not.toHaveBeenCalledWith(expect.objectContaining({ url: "/events" }));
});

test("staff can open the events page", async () => {
  signIn(PEOPLE.STAFF);
  open("/events");

  expect(await screen.findByRole("heading", { level: 1, name: "Nights" })).toBeInTheDocument();
});

test("signing in saves the session and leaves the login page", async () => {
  answers["post /auth/login"] = { token: "new-token", user: PEOPLE.USER };
  answers["get /auth/me"] = PEOPLE.USER;
  open("/login");

  await userEvent.type(await screen.findByLabelText("Email"), PEOPLE.USER.email);
  await userEvent.type(screen.getByLabelText("Password"), "a-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

  await vi.waitFor(() => expect(localStorage.getItem("raveos_token")).toBe("new-token"));
  await vi.waitFor(() => expect(screen.queryByRole("heading", { name: "Welcome back" })).toBeNull());
});

test.each([
  ["/", "Rave Club Morocco"],
  ["/join-party", "Nights"],
  ["/book-artist", "Book an artist"],
])("a visitor can open %s without an account", async (path, title) => {
  open(path);

  expect(await screen.findByRole("heading", { level: 1, name: title })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Sign in" })).toBeInTheDocument();
  expect(api.defaults.adapter).not.toHaveBeenCalledWith(
    expect.objectContaining({ url: "/artist-booking-requests/mine" })
  );
});

test("a visitor who requests an artist signs in first, then comes back", async () => {
  answers["get /artists/available"] = [{ id: "a1", stageName: "DJ Test", genre: "Techno", bookingPrice: 1000 }];
  answers["post /auth/login"] = { token: "new-token", user: PEOPLE.USER };
  answers["get /auth/me"] = PEOPLE.USER;
  open("/book-artist");

  await userEvent.click(await screen.findByRole("button", { name: "Sign in to request: DJ Test" }));
  await userEvent.type(await screen.findByLabelText("Email"), PEOPLE.USER.email);
  await userEvent.type(screen.getByLabelText("Password"), "a-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByRole("heading", { level: 1, name: "Book an artist" })).toBeInTheDocument();
});

test("an expired session signs out and asks to sign in again", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /auth/me"] = { status: 401, message: "Please sign in again" };
  answers["get /events"] = { status: 401, message: "Please sign in again" };
  open("/events");

  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  expect(localStorage.getItem("raveos_token")).toBeNull();
});

test("a server problem does not sign anyone out", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /auth/me"] = { status: 503 };
  open("/events");

  expect(await screen.findByRole("heading", { level: 1, name: "Nights" })).toBeInTheDocument();
  expect(localStorage.getItem("raveos_token")).toBe("token");
});

test("changing the password keeps this session with its new token", async () => {
  signIn(PEOPLE.USER);
  answers["post /me/password"] = { token: "new-token", user: PEOPLE.USER };
  open("/privacy-account");

  await userEvent.type(await screen.findByLabelText("Current password"), "old-password");
  await userEvent.type(screen.getByLabelText("New password"), "new-password");
  await userEvent.type(screen.getByLabelText("Repeat the new password"), "different");
  await userEvent.click(screen.getByRole("button", { name: "Change the password" }));
  expect(await screen.findByText("The two passwords are different")).toBeInTheDocument();

  await userEvent.clear(screen.getByLabelText("Repeat the new password"));
  await userEvent.type(screen.getByLabelText("Repeat the new password"), "new-password");
  await userEvent.click(screen.getByRole("button", { name: "Change the password" }));
  await vi.waitFor(() => expect(localStorage.getItem("raveos_token")).toBe("new-token"));
});

test("a customer corrects their name but not their email", async () => {
  signIn(PEOPLE.USER);
  answers["put /me/profile"] = { token: "token", user: { ...PEOPLE.USER, name: "Sara B" } };
  open("/privacy-account");

  const email = await screen.findByLabelText("Email");
  expect(email).toHaveValue(PEOPLE.USER.email);
  expect(email).toHaveAttribute("readonly");
  await userEvent.click(screen.getByRole("button", { name: "Save" }));

  await vi.waitFor(() => expect(api.defaults.adapter).toHaveBeenCalledWith(
    expect.objectContaining({ url: "/me/profile", data: JSON.stringify({ name: "Sara", marketingConsent: false }) })
  ));
});

test("deletion requests show their date limit", async () => {
  signIn(PEOPLE.ADMIN);
  const daysAgo = (days) => new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
  answers["get /users"] = pageOf([
    { id: "12", name: "Late", email: "c@test.local", role: "USER", active: true, deletionRequestedAt: daysAgo(31) },
    { id: "11", name: "Recent", email: "b@test.local", role: "USER", active: true, deletionRequestedAt: daysAgo(2) },
    { id: "10", name: "Normal", email: "a@test.local", role: "USER", active: true },
  ]);
  open("/users");

  await screen.findByText("Normal");
  const rows = screen.getAllByRole("row").slice(1);
  expect(rows[0]).toHaveTextContent(/Late.*Overdue since \d+ \w+ \d{4}/);
  expect(rows[1]).toHaveTextContent(/Recent.*Delete before \d+ \w+ \d{4}/);
  expect(rows[2]).toHaveTextContent("Normal");
});

const NIGHT = { id: "e1", name: "Night", date: "2099-01-10", startTime: "22:00:00", endTime: "05:00:00", status: "CONFIRMED", location: "Kenitra", capacity: 200, enrolled: 7, actualAttendance: 0, standardPrice: 150, vipPrice: 0 };
const TICKET = { id: "t1", eventId: "e1", customerName: "Guest", customerEmail: "g@test.local", ticketType: "EARLY_BIRD", price: 150, status: "VALID" };

test("tickets are searched on the server and read page by page", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /events"] = [NIGHT];
  answers["get /tickets/stats"] = { total: 60, valid: 50, used: 4, revenue: 8100 };
  answers["get /tickets"] = pageOf([TICKET], 0, 60);
  open("/tickets");

  expect(await screen.findByText("Guest")).toBeInTheDocument();
  expect(screen.getByText("8,100 DH")).toBeInTheDocument();
  expect(screen.getByText("1–25 of 60")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Previous" })).toBeDisabled();

  await userEvent.type(screen.getByRole("searchbox"), "guest");
  await userEvent.click(within(screen.getByRole("search")).getByRole("button", { name: "Search" }));
  await vi.waitFor(() => expect(lastParams("/tickets")).toMatchObject({ q: "guest", page: 0 }));
  await userEvent.click(await screen.findByRole("button", { name: "Next" }));
  await vi.waitFor(() => expect(lastParams("/tickets")).toMatchObject({ q: "guest", page: 1 }));
});

test("editing a ticket keeps its type", async () => {
  signIn(PEOPLE.STAFF);
  answers["get /events"] = [NIGHT];
  answers["get /tickets/stats"] = { total: 1, valid: 1, used: 0, revenue: 150 };
  answers["get /tickets"] = pageOf([TICKET]);
  answers["put /tickets/t1"] = TICKET;
  open("/tickets");

  await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  expect(screen.getByRole("option", { name: "Night (7/200)" })).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "Save the ticket" }));

  await vi.waitFor(() => {
    const call = api.defaults.adapter.mock.calls.map(([config]) => config).find((config) => config.method === "put");
    expect(JSON.parse(call.data)).toMatchObject({ ticketType: "EARLY_BIRD", price: 150 });
  });
});

test("a price left empty in the event form is sent empty", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /events"] = [NIGHT];
  answers["put /events/e1"] = NIGHT;
  open("/events");

  await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  await userEvent.click(screen.getByRole("button", { name: "Save the night" }));

  await vi.waitFor(() => {
    const call = api.defaults.adapter.mock.calls.map(([config]) => config).find((config) => config.method === "put");
    expect(JSON.parse(call.data)).toMatchObject({ earlyBirdPrice: null, standardPrice: 150, vipPrice: 0 });
  });
});

test("cancelling a night from its form asks first", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /events"] = [NIGHT];
  answers["put /events/e1"] = { ...NIGHT, status: "CANCELLED" };
  open("/events");

  await userEvent.click(await screen.findByRole("button", { name: "Edit" }));
  await userEvent.selectOptions(document.querySelector("select[name=status]"), "CANCELLED");
  await userEvent.click(screen.getByRole("button", { name: "Save the night" }));

  expect(await screen.findByText(/its tickets and reservations will be cancelled too/i)).toBeInTheDocument();
  expect(sent("put /events/e1")).toHaveLength(0);
  await userEvent.click(screen.getByRole("button", { name: "Cancel the night" }));
  await vi.waitFor(() => expect(sent("put /events/e1")).toHaveLength(1));
});
