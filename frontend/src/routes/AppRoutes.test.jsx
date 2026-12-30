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
};

let answers;

// Only the network is replaced. Everything else is the real application.
beforeEach(() => {
  answers = {};
  api.defaults.adapter = vi.fn(async (config) => {
    const data = answers[`${config.method} ${config.url}`] ?? [];
    return { data, status: 200, statusText: "OK", headers: {}, config };
  });
});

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
