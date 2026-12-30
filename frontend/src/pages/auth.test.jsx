import { screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { answers, open, sent } from "../test/app.jsx";

async function fillRegister() {
  await userEvent.type(await screen.findByLabelText("Name"), "Sara Test");
  await userEvent.type(screen.getByLabelText("Email"), "sara@test.local");
  await userEvent.type(screen.getByLabelText("Password"), "a-password");
}

test("a wrong password is explained on the login page", async () => {
  answers["post /auth/login"] = { status: 401, message: "Invalid email or password" };
  open("/login");

  await userEvent.type(await screen.findByLabelText("Email"), "sara@test.local");
  await userEvent.type(screen.getByLabelText("Password"), "wrong");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Invalid email or password");
  expect(screen.getByLabelText("Email")).toHaveValue("sara@test.local");
});

test("login asks for both fields before it calls the server", async () => {
  open("/login");

  await userEvent.type(await screen.findByLabelText("Email"), "not-an-email");
  await userEvent.click(screen.getByRole("button", { name: "Sign in" }));

  expect(await screen.findByText("Enter your email")).toBeInTheDocument();
  expect(screen.getByText("Enter your password")).toBeInTheDocument();
  expect(sent("post /auth/login")).toEqual([]);
});

test("an account needs the privacy policy, and news stay optional", async () => {
  answers["post /auth/register/customer"] = {};
  open("/register");

  await fillRegister();
  await userEvent.click(screen.getByRole("button", { name: "Create my account" }));
  expect(await screen.findByText("Confirm that you have read the privacy policy")).toBeInTheDocument();
  expect(sent("post /auth/register/customer")).toEqual([]);

  await userEvent.click(screen.getByRole("checkbox", { name: /I have read the/ }));
  await userEvent.click(screen.getByRole("button", { name: "Create my account" }));

  expect(await screen.findByText("Your account is ready. You can sign in.")).toBeInTheDocument();
  expect(sent("post /auth/register/customer")).toEqual([{
    name: "Sara Test",
    email: "sara@test.local",
    password: "a-password",
    privacyAcknowledged: true,
    marketingConsent: false,
  }]);
});

test("a refused registration keeps the form", async () => {
  answers["post /auth/register/customer"] = { status: 503 };
  open("/register");

  await fillRegister();
  await userEvent.click(screen.getByRole("checkbox", { name: /I have read the/ }));
  await userEvent.click(screen.getByRole("button", { name: "Create my account" }));

  expect(await screen.findByRole("alert")).toBeInTheDocument();
  expect(screen.getByLabelText("Name")).toHaveValue("Sara Test");
});
