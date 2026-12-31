import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { beforeEach, expect, test, vi } from "vitest";
import fr from "../content/fr.json";
import { PEOPLE, answers, open, sent, signIn } from "../test/app.jsx";

const NIGHT = {
  id: "e1", name: "First night", artistName: "DJ Noor", location: "Venue", status: "CONFIRMED",
  date: "2099-01-10", startTime: "22:00:00", endTime: "05:00:00", standardPrice: 150, vipPrice: 300, soldOut: false,
};
const PHOTOS = Object.keys(import.meta.glob("../../public/**/*.webp")).map((file) => file.replace("../../public", ""));

const nextNight = () => within(screen.getByRole("region", { name: "Next night" }));
const header = () => within(screen.getByRole("banner"));

beforeEach(() => {
  answers["get /events/public"] = [NIGHT];
});

test("the next night comes from the server, with its date, price and Reserve", async () => {
  open("/");

  expect(await screen.findByRole("heading", { name: "First night" })).toBeInTheDocument();
  expect(nextNight().getByText("Saturday 10 January, 22:00")).toBeInTheDocument();
  expect(nextNight().getByText("DJ Noor, Venue")).toBeInTheDocument();
  expect(nextNight().getByText("From 150 DH")).toBeInTheDocument();
  expect(nextNight().getByRole("link", { name: "Reserve" })).toHaveAttribute("href", "/reserve/e1");
});

test("the first photo is asked for first, without a warning", async () => {
  const warnings = vi.spyOn(console, "error").mockImplementation(() => {});
  open("/home");
  await screen.findByRole("heading", { name: "First night" });

  expect(document.querySelector(".hero-photo")).toHaveAttribute("fetchpriority", "high");
  expect(warnings).not.toHaveBeenCalled();
  warnings.mockRestore();
});

test("of two nights on the same day, the first to start is shown", async () => {
  answers["get /events/public"] = [
    { ...NIGHT, id: "e2", name: "Late", startTime: "23:00:00" },
    { ...NIGHT, id: "e3", name: "Early", startTime: "18:00:00" },
  ];
  open("/home");

  expect(await screen.findByRole("heading", { name: "Early" })).toBeInTheDocument();
  expect(screen.queryByText("Late")).toBeNull();
});

test.each([
  ["Sold out", { soldOut: true }],
  ["Tickets are not on sale yet", { standardPrice: null, vipPrice: null }],
])("a night that says %s has no Reserve", async (text, change) => {
  answers["get /events/public"] = [{ ...NIGHT, ...change }];
  open("/home");

  expect(await screen.findByText(text)).toBeInTheDocument();
  expect(screen.queryByRole("link", { name: "Reserve" })).toBeNull();
  expect(screen.getByRole("link", { name: "See all nights" })).toHaveAttribute("href", "/join-party");
});

test("without a night, the page points to Instagram", async () => {
  answers["get /events/public"] = [];
  open("/home");

  expect(nextNight().getByText("Loading...")).toBeInTheDocument();
  expect(await screen.findByRole("heading", { name: "No night is open yet" })).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Follow on Instagram" }))
    .toHaveAttribute("href", "https://www.instagram.com/raveclubmorocco/");
});

test("after an error, the visitor can try again", async () => {
  answers["get /events/public"] = { status: 503 };
  open("/home");

  expect(await screen.findByText("The nights could not be loaded.")).toBeInTheDocument();
  answers["get /events/public"] = [NIGHT];
  await userEvent.click(screen.getByRole("button", { name: "Try again" }));
  expect(await screen.findByRole("heading", { name: "First night" })).toBeInTheDocument();
});

test("the switch turns the whole page to French", async () => {
  open("/home");
  await screen.findByRole("heading", { name: "First night" });
  await userEvent.click(header().getByRole("button", { name: "Français" }));

  expect(screen.getByText("Samedi 10 janvier, 22:00")).toBeInTheDocument();
  expect(screen.getByText("À partir de 150 DH")).toBeInTheDocument();
  expect(screen.getByRole("heading", { name: fr.home.teamTitle })).toBeInTheDocument();
  expect(header().getByRole("link", { name: "Se connecter" })).toBeInTheDocument();
});

test.each([
  ["USER", "My account", "/privacy-account"],
  ["STAFF", "Back office", "/dashboard"],
])("signed in as %s, the header shows %s and Sign out", async (role, name, path) => {
  signIn(PEOPLE[role]);
  open("/home");

  expect(header().getByRole("link", { name })).toHaveAttribute("href", path);
  await userEvent.click(header().getByRole("button", { name: "Sign out" }));
  expect(header().getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  expect(localStorage.getItem("raveos_token")).toBeNull();
});

test("a customer sees the team's answer to a request, once", async () => {
  signIn(PEOPLE.USER);
  answers["get /artist-booking-requests/mine"] = [
    { id: "r1", artistName: "DJ Noor", eventType: "Birthday", eventDate: "2099-02-01", status: "CONFIRMED" },
    { id: "r2", artistName: "DJ Seen", eventType: "Birthday", eventDate: "2099-02-01", status: "DECLINED", notificationRead: true },
  ];
  open("/home");

  const answer = await screen.findByText("Your request for DJ Noor (Birthday, 1 February 2099) is confirmed.");
  expect(screen.queryByText(/DJ Seen/)).toBeNull();
  await userEvent.click(within(answer.closest("aside")).getByRole("button", { name: "Close" }));
  expect(answer).not.toBeInTheDocument();
  expect(sent("post /artist-booking-requests/notifications/read")).toHaveLength(1);
});

test("every photo of the page is a file of the site", async () => {
  open("/home");
  await screen.findByRole("heading", { name: "First night" });

  const missing = [...document.querySelectorAll("img")].map((img) => img.getAttribute("src")).filter((src) => !PHOTOS.includes(src));
  expect(missing).toEqual([]);
});
