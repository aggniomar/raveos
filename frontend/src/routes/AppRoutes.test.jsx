import { AxiosError } from "axios";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, expect, test, vi } from "vitest";
import App from "../App.jsx";
import { AuthProvider } from "../context/AuthContext.jsx";
import { ToastProvider } from "../context/ToastContext.jsx";
import api from "../services/api.js";

const PEOPLE = {
  USER: { id: "1", name: "Sara", email: "sara@test.local", role: "USER" },
  STAFF: { id: "2", name: "Ali", email: "ali@test.local", role: "STAFF" },
  ADMIN: { id: "3", name: "Omar", email: "omar@test.local", role: "ADMIN" },
};

let answers;

// Only the network is replaced. Everything else is the real application.
beforeEach(() => {
  answers = {};
  api.defaults.adapter = vi.fn(async (config) => {
    const data = answers[`${config.method} ${config.url}`] ?? [];
    if (data.status >= 400) {
      const response = { data: { message: data.message }, status: data.status, headers: {}, config };
      throw new AxiosError("Refused", undefined, config, {}, response);
    }
    return { data, status: 200, statusText: "OK", headers: {}, config };
  });
});

const pageOf = (items, page = 0, total = items.length) => ({ items, page, size: 25, total });

function lastParams(url) {
  return api.defaults.adapter.mock.calls.map(([config]) => config).filter((config) => config.url === url).at(-1)?.params;
}

function signIn(user) {
  localStorage.setItem("raveos_token", "token");
  localStorage.setItem("raveos_user", JSON.stringify(user));
  answers["get /auth/me"] = user;
}

function open(path) {
  render(
    <MemoryRouter initialEntries={[path]}>
      <AuthProvider>
        <ToastProvider>
          <App />
        </ToastProvider>
      </AuthProvider>
    </MemoryRouter>
  );
}

test("a visitor who opens the back office is sent to the login page", async () => {
  open("/events");

  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
});

test("a visitor can read the privacy policy", async () => {
  open("/privacy");

  expect(await screen.findByRole("heading", { name: "Your data, clearly explained" })).toBeInTheDocument();
});

test("a customer cannot open the back office", async () => {
  signIn(PEOPLE.USER);
  open("/events");

  expect(await screen.findByRole("heading", { level: 1 })).not.toHaveTextContent("Events");
  expect(api.defaults.adapter).not.toHaveBeenCalledWith(expect.objectContaining({ url: "/events" }));
});

test("staff can open the events page", async () => {
  signIn(PEOPLE.STAFF);
  open("/events");

  expect(await screen.findByRole("heading", { level: 1, name: /events/i })).toBeInTheDocument();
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
  ["/", /become a raver/i],
  ["/join-party", /join a party/i],
  ["/book-artist", /book a dj/i],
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

  await userEvent.click(await screen.findByRole("button", { name: "Request booking" }));
  await userEvent.type(await screen.findByLabelText("Email"), PEOPLE.USER.email);
  await userEvent.type(screen.getByLabelText("Password"), "a-password");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByRole("heading", { level: 1, name: /book a dj/i })).toBeInTheDocument();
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

  expect(await screen.findByRole("heading", { level: 1, name: /events/i })).toBeInTheDocument();
  expect(localStorage.getItem("raveos_token")).toBe("token");
});

test("changing the password keeps this session with its new token", async () => {
  signIn(PEOPLE.USER);
  answers["post /me/password"] = { token: "new-token", user: PEOPLE.USER };
  open("/privacy-account");

  await userEvent.type(await screen.findByLabelText("Current password"), "old-password");
  await userEvent.type(screen.getByLabelText("New password"), "new-password");
  await userEvent.type(screen.getByLabelText("Repeat the new password"), "different");
  await userEvent.click(screen.getByRole("button", { name: "Change password" }));
  expect(await screen.findByText("The two passwords are different")).toBeInTheDocument();

  await userEvent.clear(screen.getByLabelText("Repeat the new password"));
  await userEvent.type(screen.getByLabelText("Repeat the new password"), "new-password");
  await userEvent.click(screen.getByRole("button", { name: "Change password" }));
  await vi.waitFor(() => expect(localStorage.getItem("raveos_token")).toBe("new-token"));
});

test("a customer corrects their name but not their email", async () => {
  signIn(PEOPLE.USER);
  answers["put /me/profile"] = { token: "token", user: { ...PEOPLE.USER, name: "Sara B" } };
  open("/privacy-account");

  const email = await screen.findByLabelText("Email");
  expect(email).toHaveValue(PEOPLE.USER.email);
  expect(email).toHaveAttribute("readonly");
  await userEvent.click(screen.getByRole("button", { name: "Save corrections" }));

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

  await userEvent.type(screen.getByPlaceholderText(/search customer/i), "guest");
  await userEvent.click(screen.getByRole("button", { name: "Filter" }));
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
  await userEvent.click(screen.getByRole("button", { name: "Save ticket" }));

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
  await userEvent.click(screen.getByRole("button", { name: "Save event" }));

  await vi.waitFor(() => {
    const call = api.defaults.adapter.mock.calls.map(([config]) => config).find((config) => config.method === "put");
    expect(JSON.parse(call.data)).toMatchObject({ earlyBirdPrice: null, standardPrice: 150, vipPrice: 0 });
  });
});

test("a visitor sees only the ticket types that are on sale", async () => {
  answers["get /events/public"] = [NIGHT];
  answers["get /events/public/e1"] = NIGHT;
  open("/join-party");

  await userEvent.click(await screen.findByRole("button", { name: "More details" }));

  expect(await screen.findByRole("button", { name: /^Standard.*150 DH/ })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: /^VIP.*Free/ })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Early bird/ })).toBeNull();
});

test("an event without prices cannot be booked", async () => {
  const unpriced = { ...NIGHT, standardPrice: null, vipPrice: null };
  answers["get /events/public"] = [unpriced];
  answers["get /events/public/e1"] = unpriced;
  open("/join-party");

  await userEvent.click(await screen.findByRole("button", { name: "More details" }));

  expect(await screen.findByRole("heading", { name: "Book a ticket" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: /^Book / })).toBeNull();
});
