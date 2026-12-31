import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { afterEach, expect, test, vi } from "vitest";
import { PEOPLE, answers, open, pageOf, sent, signIn } from "../test/app.jsx";

const ALI = { id: "9", name: "Ali", email: "ali@test.local", role: "STAFF", active: true };

const row = async (name) => (await screen.findByText(name, { selector: "strong" })).closest("tr");

afterEach(() => {
  delete document.body.dataset.density;
  delete document.body.dataset.reducedMotion;
});

test("an administrator changes a role and keeps the password", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /users"] = pageOf([ALI]);
  answers["put /users/9"] = { ...ALI, role: "MANAGER" };
  open("/users");

  await userEvent.click(within(await row("Ali")).getByRole("button", { name: "Edit" }));
  await userEvent.selectOptions(screen.getByLabelText("Role"), "MANAGER");
  await userEvent.click(screen.getByLabelText("This account can sign in"));
  await userEvent.click(screen.getByRole("button", { name: "Save the user" }));

  expect(await screen.findByText("The user is saved.")).toBeInTheDocument();
  const [saved] = sent("put /users/9");
  expect(saved).toMatchObject({ role: "MANAGER", active: false });
  expect(saved).not.toHaveProperty("password");
});

test("a new user needs a password of 8 characters, and a refusal stays in the form", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /users"] = pageOf([]);
  answers["post /users"] = { status: 503 };
  open("/users");

  expect(await screen.findByText("No user matches this search.")).toBeInTheDocument();
  await userEvent.click(screen.getByRole("button", { name: "New user" }));
  await userEvent.type(screen.getByLabelText("Name"), "Nadia");
  await userEvent.type(screen.getByLabelText("Email"), "nadia@test.local");
  await userEvent.type(screen.getByLabelText("Password"), "short");
  await userEvent.click(screen.getByRole("button", { name: "Save the user" }));
  expect(await screen.findByText("Write 8 to 72 characters")).toBeInTheDocument();
  expect(sent("post /users")).toHaveLength(0);

  await userEvent.type(screen.getByLabelText("Password"), "-but-longer");
  await userEvent.click(screen.getByRole("button", { name: "Save the user" }));
  expect(await screen.findByRole("alert")).toHaveTextContent("The user could not be saved");
  expect(screen.getByLabelText("Name")).toHaveValue("Nadia");
});

test("the question names the account before it is deleted", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /users"] = pageOf([ALI]);
  open("/users");

  await userEvent.click(within(await row("Ali")).getByRole("button", { name: "Delete" }));
  const question = await screen.findByRole("alertdialog");
  expect(question).toHaveTextContent("Delete the account of Ali?");
  await userEvent.click(within(question).getByRole("button", { name: "Keep it" }));
  expect(sent("delete /users/9")).toHaveLength(0);
});

test("a manager reads the activity but not the users", async () => {
  signIn(PEOPLE.MANAGER);
  answers["get /activities"] = pageOf([
    { id: "1", title: "Opening night", type: "EVENT", action: "CREATED", actorName: "Ali", actorRole: "STAFF", createdAt: "2026-12-28T18:30:00Z" },
    { id: "2", title: "Closing night", type: "EVENT", action: "DELETED", createdAt: null },
    { id: "3", title: "A customer signed up", type: "USER", action: "CREATED", actorName: "System", actorRole: "SYSTEM", createdAt: "2026-12-28T18:30:00Z" },
  ]);
  open("/activity");

  expect(await row("Opening night")).toHaveTextContent(/Night.*Ali.*Staff.*Created.*28 December 2026/);
  expect(await row("Closing night")).toHaveTextContent("The site");
  expect(await row("A customer signed up")).toHaveTextContent("The site");
  expect(screen.queryByText(/system/i)).toBeNull();
  expect(screen.queryByRole("link", { name: "Users" })).toBeNull();
});

test("the display choices are kept on this device", async () => {
  signIn(PEOPLE.STAFF);
  open("/settings");

  await userEvent.selectOptions(await screen.findByLabelText("Space between lines"), "comfortable");
  await userEvent.click(screen.getByLabelText("Less movement on the screen"));
  await userEvent.click(screen.getByRole("button", { name: "Save" }));
  expect(document.body.dataset).toMatchObject({ density: "comfortable", reducedMotion: "true" });

  await userEvent.click(screen.getByRole("button", { name: "Restore the defaults" }));
  expect(document.body.dataset).toMatchObject({ density: "compact", reducedMotion: "false" });
  await userEvent.selectOptions(screen.getByLabelText("Language of the site"), "fr");
  await vi.waitFor(() => expect(screen.getByRole("heading", { level: 1 })).toHaveTextContent("Paramètres"));
});

test("less movement also counts on the public pages", async () => {
  localStorage.setItem("raveos_ui_preferences", JSON.stringify({ reducedMotion: true }));
  open("/home");

  await vi.waitFor(() => expect(document.body.dataset.reducedMotion).toBe("true"));
});
