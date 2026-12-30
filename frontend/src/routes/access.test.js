import { expect, test } from "vitest";
import { canAccess, landingPath } from "./access.js";

test.each([
  ["/users", "ADMIN", true],
  ["/users", "MANAGER", false],
  ["/activity", "STAFF", false],
  ["/dashboard", "USER", false],
  ["/home", "USER", true],
  ["/home", undefined, true],
  ["/dashboard", undefined, false],
  ["/login", "ADMIN", false],
  ["https://example.net", "ADMIN", false],
])("%s for %s: %s", (path, role, allowed) => {
  expect(canAccess(path, role)).toBe(allowed);
});

test("after login, people return to the page they asked for only if they may see it", () => {
  expect(landingPath("/events", "STAFF")).toBe("/events");
  expect(landingPath("/events", "USER")).toBe("/home");
  expect(landingPath("//example.net", "STAFF")).toBe("/dashboard");
});
