import { expect, test } from "vitest";
import { fromPrice, money, ticketPrice, typedPrice } from "./money.js";

test.each([
  [1500, "1,500 DH"],
  ["150.5", "150.50 DH"],
  [0, "0 DH"],
  [null, "—"],
  ["", "—"],
])("money(%s) is %s", (value, text) => {
  expect(money(value)).toBe(text);
});

test("an empty ticket price is not on sale, and 0 is free", () => {
  expect(ticketPrice(null)).toBe("Not on sale");
  expect(ticketPrice(0)).toBe("Free");
  expect(ticketPrice(150)).toBe("150 DH");
});

test("an empty price field stays empty and does not become 0", () => {
  expect(typedPrice("")).toBeNull();
  expect(typedPrice(null)).toBeNull();
  expect(typedPrice("0")).toBe(0);
  expect(typedPrice("150.5")).toBe(150.5);
});

test("the lowest price on sale is shown on the event card", () => {
  expect(fromPrice({ earlyBirdPrice: null, standardPrice: 150, vipPrice: 100 })).toBe("From 100 DH");
  expect(fromPrice({ earlyBirdPrice: 0, standardPrice: 150 })).toBe("From 0 DH");
  expect(fromPrice({ standardPrice: 0 })).toBe("Free");
  expect(fromPrice({})).toBe("Tickets are not on sale yet");
});
