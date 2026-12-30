import { expect, test } from "vitest";
import { formatDay, formatMoment } from "../utils/clubTime.js";
import { fromPrice, money, ticketPrice } from "../utils/money.js";
import { savedLanguage, serverErrorIn, serverTextIn, textIn } from "./language.js";

const refused = (message, details = []) => ({ response: { data: { message, details } } });
const spaces = (text) => text.replace(/\s/g, " ");

test("a text takes its values and keeps a placeholder without one", () => {
  expect(textIn("en", "common.fromPrice", { price: "100 DH" })).toBe("From 100 DH");
  expect(textIn("fr", "common.fromPrice", { price: "100 DH" })).toBe("À partir de 100 DH");
  expect(textIn("en", "register.acceptPrivacy")).toBe("I have read the {link}");
  expect(() => textIn("en", "common.unknown")).toThrow("common.unknown");
});

test("the site is in English until the visitor chooses French", () => {
  expect(savedLanguage()).toBe("en");
  localStorage.setItem("raveos_language", "de");
  expect(savedLanguage()).toBe("en");
  localStorage.setItem("raveos_language", "fr");
  expect(savedLanguage()).toBe("fr");
});

test("prices and dates follow the language", () => {
  expect(spaces(money(1500, "fr"))).toBe("1 500 DH");
  expect(money(150.5, "fr")).toBe("150,50 DH");
  expect(ticketPrice(0, "fr")).toBe("Gratuit");
  expect(ticketPrice(null, "fr")).toBe("Pas en vente");
  expect(fromPrice({ standardPrice: 150, vipPrice: 100 }, "fr")).toBe("À partir de 100 DH");
  expect(fromPrice({}, "fr")).toBe("Les billets ne sont pas encore en vente");
  expect(formatDay("2027-03-12", "fr")).toBe("12 mars 2027");
  expect(formatDay("", "fr")).toBe("Date à venir");
  expect(formatMoment("2027-07-12T20:30:00Z", "fr")).toMatch(/^12 juillet 2027/);
});

test("a server message is translated", () => {
  expect(serverErrorIn("en", refused("This event is over"), "Try again")).toBe("This event is over");
  expect(serverErrorIn("fr", refused("This event is over"), "Réessayer")).toBe("Cette soirée est terminée");
});

test.each([
  ["a message without a translation", refused("Something new")],
  ["technical details", refused("Validation failed", ["name: must not be blank"])],
  ["no answer from the server", new Error("Network Error")],
])("%s gives the text of the page in French", (_, error) => {
  expect(serverErrorIn("fr", error, "Réessayer")).toBe("Réessayer");
});

test("a server sentence with values is translated", () => {
  expect(serverErrorIn("fr", refused("Already inside: 2 of 4. Check the number and try again."), "Réessayer"))
    .toBe("Déjà à l’intérieur : 2 sur 4. Vérifiez le nombre et réessayez.");
  expect(serverTextIn("fr", 'Cancelled event "Night (1+1)"')).toBe("Soirée « Night (1+1) » annulée");
  expect(serverTextIn("fr", 'Created a staff account "Ali"')).toBe("Compte équipe « Ali » créé");
  expect(serverTextIn("fr", "Something new")).toBe("Something new");
  expect(serverTextIn("en", "Cancelled a ticket")).toBe("Cancelled a ticket");
});
