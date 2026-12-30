import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { answers, open } from "../test/app.jsx";

test("the switch changes the language and remembers it", async () => {
  open("/login");
  expect(await screen.findByRole("heading", { name: "Welcome back" })).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Français" }));
  expect(screen.getByRole("heading", { name: "Bon retour parmi nous" })).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Français", pressed: true })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("fr");
  expect(localStorage.getItem("raveos_language")).toBe("fr");

  await userEvent.click(screen.getByRole("button", { name: "English" }));
  expect(screen.getByRole("heading", { name: "Welcome back" })).toBeInTheDocument();
  expect(document.documentElement.lang).toBe("en");
});

test("a refused login is explained in French", async () => {
  localStorage.setItem("raveos_language", "fr");
  answers["post /auth/login"] = { status: 401, message: "Invalid email or password" };
  open("/login");

  await userEvent.type(await screen.findByLabelText("E-mail"), "sara@test.local");
  await userEvent.type(screen.getByLabelText("Mot de passe"), "wrong");
  await userEvent.click(screen.getByRole("button", { name: "Se connecter" }));

  expect(await screen.findByText("L’e-mail ou le mot de passe est incorrect")).toBeInTheDocument();
});
