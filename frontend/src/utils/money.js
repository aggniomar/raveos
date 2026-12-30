import { textIn } from "../content/language.js";

const CENTS = { minimumFractionDigits: 2, maximumFractionDigits: 2 };
const NUMBER = { en: new Intl.NumberFormat("en"), fr: new Intl.NumberFormat("fr") };
const WITH_CENTS = { en: new Intl.NumberFormat("en", CENTS), fr: new Intl.NumberFormat("fr", CENTS) };

function isEmpty(value) {
  return value === null || value === undefined || value === "";
}

/** A count: 9,120 or 9 120. */
export function number(value, language = "en") {
  return NUMBER[language].format(value);
}

/** Every amount on the site is shown by this function, in dirhams. */
export function money(value, language = "en") {
  if (isEmpty(value)) {
    return "—";
  }
  const amount = Number(value);
  return `${(Number.isInteger(amount) ? NUMBER : WITH_CENTS)[language].format(amount)} DH`;
}

/** For tickets: no price means not on sale, and 0 means free. */
export function ticketPrice(value, language = "en") {
  if (isEmpty(value)) {
    return textIn(language, "common.notOnSale");
  }
  return Number(value) === 0 ? textIn(language, "common.free") : money(value, language);
}

/** The value of a price field. Number("") is 0, which would make the ticket free. */
export function typedPrice(value) {
  return isEmpty(value) ? null : Number(value);
}

/** What the event card says: the lowest price on sale. */
export function fromPrice(event, language = "en") {
  const prices = [event.earlyBirdPrice, event.standardPrice, event.vipPrice]
    .filter((price) => !isEmpty(price))
    .map(Number);
  if (prices.length === 0) {
    return textIn(language, "nights.notOnSaleYet");
  }
  if (Math.max(...prices) === 0) {
    return textIn(language, "common.free");
  }
  return textIn(language, "common.fromPrice", { price: money(Math.min(...prices), language) });
}
