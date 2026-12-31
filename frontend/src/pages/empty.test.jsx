import { screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { expect, test } from "vitest";
import { PEOPLE, answers, open, signIn } from "../test/app.jsx";

const LOGO = "/logo-white.webp";
const NIGHT = { id: "e1", name: "First night", status: "CONFIRMED", date: "2099-01-10", startTime: "22:00", endTime: "05:00", location: "Kenitra" };

const pictures = (node) => [...node.querySelectorAll("img")].map((img) => img.getAttribute("src"));

test("an artist without a photo shows the club's logo", async () => {
  answers["get /artists/available"] = [{ id: "a1", stageName: "DJ Noor", bookingPrice: 2000 }];
  open("/book-artist");

  expect(await screen.findByRole("img", { name: "Portrait of DJ Noor" })).toHaveAttribute("src", LOGO);
});

test("a night without a photo shows the club's logo, in the list and on its page", async () => {
  answers["get /events/public"] = [NIGHT];
  answers["get /events/public/e1"] = NIGHT;
  open("/join-party");

  const card = (await screen.findByRole("heading", { name: "First night" })).closest("article");
  expect(pictures(card)).toEqual([LOGO]);
  await userEvent.click(within(card).getByRole("link", { name: "Details: First night" }));
  expect(pictures(await screen.findByRole("complementary", { name: "Night" }))).toEqual([LOGO]);
});

test("the dashboard explains itself when there is no data", async () => {
  signIn(PEOPLE.ADMIN);
  answers["get /dashboard/stats"] = {
    revenue: 0, upcomingEvents: 0, totalBookings: 0, totalEvents: 0, attendance: 0, totalArtists: 0, totalEquipment: 0,
    totalUsers: 1, eventsByStatus: { PLANNED: 0, CONFIRMED: 0 }, bookingsByStatus: { PENDING: 0 },
    eventsPerMonth: [{ label: "Dec 2026", value: 0 }], revenuePerMonth: [{ label: "Dec 2026", value: 0 }], attendanceByEvent: [], recentActivity: [],
  };
  open("/dashboard");

  expect(await screen.findByText("No revenue in these months.")).toBeInTheDocument();
  expect(screen.getByText("No nights yet.")).toBeInTheDocument();
  expect(screen.getByText("No bookings yet.")).toBeInTheDocument();
});

test("an artist application starts without an invented price", async () => {
  signIn(PEOPLE.USER);
  open("/privacy-account");

  await userEvent.click(await screen.findByRole("button", { name: "Apply" }));
  expect(document.querySelector("input[name=bookingPrice]")).toHaveValue(null);
});

test("the dashboard of an administrator has every number, and staff do not see the money", async () => {
  const stats = {
    revenue: 86500, upcomingEvents: 4, totalBookings: 1, totalEvents: 2, attendance: 265, totalArtists: 3, totalEquipment: 5,
    totalUsers: 128, eventsByStatus: { PLANNED: 2 }, bookingsByStatus: { PENDING: 1 },
    eventsPerMonth: [{ label: "Dec 2026", value: 2 }], revenuePerMonth: [{ label: "Dec 2026", value: 86500 }],
    attendanceByEvent: [{ label: "Closing", value: 265 }],
    recentActivity: [{ type: "EVENT", title: "Opening", status: "CONFIRMED", at: "2026-12-30T10:00:00Z" }],
  };
  signIn(PEOPLE.ADMIN);
  answers["get /dashboard/stats"] = stats;
  answers["get /bookings"] = [{ id: "b1", event: NIGHT, artist: { stageName: "DJ Noor" }, bookingDate: "2099-01-10", amount: 2000, status: "PENDING" }];
  const { unmount } = open("/dashboard");

  expect(await screen.findAllByText("86,500 DH")).toHaveLength(2);
  expect(screen.getByText("Dec 2026")).toBeInTheDocument();
  expect(screen.getByText("DJ Noor, 10 January 2099, 2,000 DH")).toBeInTheDocument();
  expect(within(screen.getByRole("navigation", { name: "Quick actions" })).getAllByRole("link")).toHaveLength(5);
  unmount();

  signIn(PEOPLE.STAFF);
  answers["get /dashboard/stats"] = { ...stats, revenue: 0, totalUsers: 0, revenuePerMonth: [] };
  open("/dashboard");
  expect(await screen.findByRole("heading", { name: "Nights by month" })).toBeInTheDocument();
  expect(screen.queryByText("Revenue")).toBeNull();
  expect(within(screen.getByRole("navigation", { name: "Quick actions" })).getAllByRole("link")).toHaveLength(2);
});
