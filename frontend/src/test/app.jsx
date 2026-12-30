import { AxiosError } from "axios";
import { render } from "@testing-library/react";
import { MemoryRouter } from "react-router-dom";
import { beforeEach, vi } from "vitest";
import App from "../App.jsx";
import { AuthProvider } from "../context/AuthContext.jsx";
import { LanguageProvider } from "../context/LanguageContext.jsx";
import { ToastProvider } from "../context/ToastContext.jsx";
import api from "../services/api.js";

export const PEOPLE = {
  USER: { id: "1", name: "Sara", email: "sara@test.local", role: "USER" },
  STAFF: { id: "2", name: "Ali", email: "ali@test.local", role: "STAFF" },
  ADMIN: { id: "3", name: "Omar", email: "omar@test.local", role: "ADMIN" },
  MANAGER: { id: "3", name: "Omar", email: "omar@test.local", role: "MANAGER" },
};

/** What the pretend server answers, for example answers["get /events"]. Empty before each test. */
export const answers = {};

// Only the network is replaced. Everything else is the real application.
beforeEach(() => {
  Object.keys(answers).forEach((key) => delete answers[key]);
  api.defaults.adapter = vi.fn(async (config) => {
    const data = answers[`${config.method} ${config.url}`] ?? [];
    if (data.status >= 400) {
      const response = { data: { message: data.message }, status: data.status, headers: {}, config };
      throw new AxiosError("Refused", undefined, config, {}, response);
    }
    return { data, status: 200, statusText: "OK", headers: {}, config };
  });
});

export const pageOf = (items, page = 0, total = items.length) => ({ items, page, size: 25, total });

export function lastParams(url) {
  return api.defaults.adapter.mock.calls.map(([config]) => config).filter((config) => config.url === url).at(-1)?.params;
}

export function signIn(user) {
  localStorage.setItem("raveos_token", "token");
  localStorage.setItem("raveos_user", JSON.stringify(user));
  answers["get /auth/me"] = user;
}

export function open(path) {
  return render(
    <MemoryRouter initialEntries={[path]}>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </MemoryRouter>
  );
}

/** What the page sent, for example sent("post /reservations"). */
export function sent(route) {
  return api.defaults.adapter.mock.calls.map(([config]) => config)
    .filter((config) => `${config.method} ${config.url}` === route)
    .map((config) => (config.data ? JSON.parse(config.data) : null));
}
