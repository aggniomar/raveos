import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { PEOPLE, answers, open, sent, signIn } from "../test/app.jsx";

const APPLICATION = { id: "p1", stageName: "DJ Test", genre: "Techno", status: "PENDING" };

test("a customer sends an artist application, without a phone, and sees it under review", async () => {
  signIn(PEOPLE.USER);
  answers["post /artist-applications"] = APPLICATION;
  open("/privacy-account");

  const save = await screen.findByRole("button", { name: "Save" });
  expect(save).toHaveClass("button-main");
  await userEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(save).not.toHaveClass("button-main");
  await userEvent.click(screen.getByRole("button", { name: "Send my application" }));
  expect(await screen.findByText("Enter your stage name")).toBeInTheDocument();
  expect(screen.getByText("Accept the rules to continue")).toBeInTheDocument();
  expect(sent("post /artist-applications")).toEqual([]);

  await userEvent.type(screen.getByLabelText("Stage name"), "DJ Test");
  await userEvent.type(screen.getByLabelText("Genre"), "Techno");
  await userEvent.type(screen.getByLabelText("Starting price (DH)"), "0");
  await userEvent.type(screen.getByLabelText("Describe your services"), "Long sets for small rooms");
  await userEvent.click(screen.getByRole("checkbox", { name: "I have read and accept these rules" }));
  answers["get /artist-applications/mine"] = [APPLICATION];
  await userEvent.click(screen.getByRole("button", { name: "Send my application" }));

  expect(await screen.findByText("Your application is being reviewed.")).toBeInTheDocument();
  expect(save).toHaveClass("button-main");
  expect(sent("post /artist-applications")).toEqual([{
    stageName: "DJ Test",
    genre: "Techno",
    phone: "",
    bookingPrice: 0,
    description: "Long sets for small rooms",
    acceptedRules: true,
  }]);
});

test("a declined application shows the message of the team and can be sent again", async () => {
  signIn(PEOPLE.USER);
  answers["get /artist-applications/mine"] = [{ ...APPLICATION, status: "DECLINED", managerMessage: "Add your past nights." }];
  open("/privacy-account");

  expect(await screen.findByText("Add your past nights.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Apply" })).toBeInTheDocument();
});

test("applications that cannot be loaded can be tried again", async () => {
  signIn(PEOPLE.USER);
  answers["get /artist-applications/mine"] = { status: 503 };
  open("/privacy-account");

  const retry = await screen.findByRole("button", { name: "Try again" });
  answers["get /artist-applications/mine"] = [];
  await userEvent.click(retry);

  expect(await screen.findByRole("button", { name: "Apply" })).toBeInTheDocument();
});

test("an accepted artist finds the way to their profile when they check again", async () => {
  signIn(PEOPLE.USER);
  answers["get /artist-applications/mine"] = [APPLICATION];
  open("/privacy-account");

  const check = await screen.findByRole("button", { name: "Check again" });
  answers["get /auth/me"] = { ...PEOPLE.USER, role: "ARTIST" };
  await userEvent.click(check);

  expect(await screen.findByRole("link", { name: "Manage my profile" })).toHaveAttribute("href", "/book-artist");
});

test("deleting an account is asked first, then can be cancelled", async () => {
  signIn(PEOPLE.USER);
  answers["post /me/deletion-request"] = { ...PEOPLE.USER, deletionRequestedAt: "2027-01-10T12:00:00Z" };
  open("/privacy-account");

  await userEvent.click(await screen.findByRole("button", { name: "Ask for deletion" }));
  expect(sent("post /me/deletion-request")).toEqual([]);
  const question = await screen.findByRole("alertdialog");
  await userEvent.click(within(question).getByRole("button", { name: "Ask for deletion" }));

  expect(await screen.findByRole("button", { name: "Cancel the deletion" })).toBeInTheDocument();
  expect(screen.getByText(/Deletion asked on/)).toBeInTheDocument();
});

test("a wrong current password is explained in the form", async () => {
  signIn(PEOPLE.USER);
  answers["post /me/password"] = { status: 400, message: "Your current password is not correct" };
  open("/privacy-account");

  await userEvent.type(await screen.findByLabelText("Current password"), "wrong");
  await userEvent.type(screen.getByLabelText("New password"), "new-password");
  await userEvent.type(screen.getByLabelText("Repeat the new password"), "new-password");
  await userEvent.click(screen.getByRole("button", { name: "Change the password" }));

  expect(await screen.findByRole("alert")).toHaveTextContent("Your current password is not correct");
});
