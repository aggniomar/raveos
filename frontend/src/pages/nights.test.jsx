import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { answers, open } from "../test/app.jsx";

const NIGHT = {
  id: "e1", name: "Night", date: "2099-01-10", startTime: "22:00:00", endTime: "05:00:00", status: "CONFIRMED",
  location: "Kenitra", artistName: "DJ Noor", standardPrice: 150, soldOut: false,
};

test("only the first night on sale has the white button", async () => {
  answers["get /events/public"] = [
    { ...NIGHT, id: "e3", name: "Third", date: "2099-01-12" },
    { ...NIGHT, id: "e2", name: "Second", date: "2099-01-11" },
    { ...NIGHT, id: "e1", name: "First", soldOut: true },
  ];
  open("/join-party");

  const cards = await screen.findAllByRole("article");
  expect(cards.map((card) => within(card).getByRole("heading").textContent)).toEqual(["First", "Second", "Third"]);
  expect(cards[0]).toHaveTextContent("Sold out");
  expect(cards[0]).toHaveTextContent("Saturday 10 January, 22:00");
  expect(within(cards[0]).getByRole("link", { name: "Details: First" })).toHaveAttribute("href", "/reserve/e1");
  const buttons = cards.map((card) => within(card).getByRole("link").classList.contains("button-main"));
  expect(buttons).toEqual([false, true, false]);
});

test("without a night, the page points to Instagram", async () => {
  open("/join-party");

  expect(await screen.findByRole("heading", { name: "No night is open yet" })).toBeInTheDocument();
});

test("a list that cannot be loaded can be tried again", async () => {
  answers["get /events/public"] = { status: 503 };
  open("/join-party");
  expect(await screen.findByRole("alert")).toHaveTextContent("The nights could not be loaded.");

  answers["get /events/public"] = [NIGHT];
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "Night" })).toBeInTheDocument();
});
