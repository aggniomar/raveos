const NUMBER = new Intl.NumberFormat("en");
const WITH_CENTS = new Intl.NumberFormat("en", { minimumFractionDigits: 2, maximumFractionDigits: 2 });

function isEmpty(value) {
  return value === null || value === undefined || value === "";
}

/** Every amount on the site is shown by this function, in dirhams. */
export function money(value) {
  if (isEmpty(value)) {
    return "—";
  }
  const amount = Number(value);
  return `${(Number.isInteger(amount) ? NUMBER : WITH_CENTS).format(amount)} DH`;
}

/** For tickets: no price means not on sale, and 0 means free. */
export function ticketPrice(value) {
  if (isEmpty(value)) {
    return "Not on sale";
  }
  return Number(value) === 0 ? "Free" : money(value);
}

/** The value of a price field. Number("") is 0, which would make the ticket free. */
export function typedPrice(value) {
  return isEmpty(value) ? null : Number(value);
}

/** What the event card says: the lowest price on sale. */
export function fromPrice(event) {
  const prices = [event.earlyBirdPrice, event.standardPrice, event.vipPrice]
    .filter((price) => !isEmpty(price))
    .map(Number);
  if (prices.length === 0) {
    return "Tickets are not on sale yet";
  }
  return Math.max(...prices) === 0 ? "Free" : `From ${money(Math.min(...prices))}`;
}
