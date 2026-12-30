import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { PEOPLE, answers, open, signIn } from "../test/app.jsx";

const LOGO = "/logo.webp";
const WHITE_LOGO = "/logo-white.webp";
const NIGHT = { id: "e1", name: "First night", status: "CONFIRMED", date: "2099-01-10", startTime: "22:00", endTime: "05:00", location: "Kenitra" };

const pictures = (node) => [...node.querySelectorAll("img")].map((img) => img.getAttribute("src"));

test("an artist without a photo shows the club's logo", async () => {
  answers["get /artists/available"] = [{ id: "a1", stageName: "DJ Noor", bookingPrice: 2000 }];
  open("/book-artist");

  expect(await screen.findByRole("img", { name: "DJ Noor" })).toHaveAttribute("src", LOGO);
});

test("a night without a photo shows the club's logo, in the list and on its page", async () => {
  answers["get /events/public"] = [NIGHT];
  answers["get /events/public/e1"] = NIGHT;
  open("/join-party");

  const card = (await screen.findByRole("heading", { name: "First night" })).closest("article");
  expect(pictures(card)).toEqual([WHITE_LOGO]);
  await userEvent.click(within(card).getByRole("link", { name: "Details: First night" }));
  expect(pictures(await screen.findByRole("complementary", { name: "Night" }))).toEqual([WHITE_LOGO]);
});

test("the dashboard explains itself when there is no data", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /dashboard/stats"] = {
    revenue: 0, upcomingEvents: 0, totalBookings: 0, totalEvents: 0, attendance: 0, totalArtists: 0, totalEquipment: 0,
    totalUsers: 1, eventsByStatus: { PLANNED: 0, CONFIRMED: 0 }, bookingsByStatus: { PENDING: 0 },
    eventsPerMonth: [{ label: "Dec 2026", value: 0 }], revenuePerMonth: [{ label: "Dec 2026", value: 0 }], attendanceByEvent: [], recentActivity: [],
  };
  open("/dashboard");

  expect(await screen.findByText("No revenue yet.")).toBeInTheDocument();
  expect(screen.getByText("No events yet.")).toBeInTheDocument();
  expect(screen.getByText("No bookings yet.")).toBeInTheDocument();
  expect(document.querySelector("canvas")).toBeNull();
});

test("an artist application starts without an invented price", async () => {
  signIn(PEOPLE.USER);
  open("/privacy-account");

  await userEvent.click(await screen.findByRole("button", { name: "Become an artist" }));
  expect(document.querySelector("input[name=bookingPrice]")).toHaveValue(null);
});
