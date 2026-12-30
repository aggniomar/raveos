import { typedPrice } from "./money.js";

/** "label" is for the back office. "text" is the name of the text for visitors, in both languages. */
export const TICKET_TYPES = [
  { id: "EARLY_BIRD", label: "Early bird", text: "tickets.earlyBird", priceField: "earlyBirdPrice" },
  { id: "STANDARD", label: "Standard", text: "tickets.standard", priceField: "standardPrice" },
  { id: "VIP", label: "VIP", text: "tickets.vip", priceField: "vipPrice" },
];

/** Only the ticket types that have a price. */
export function typesOnSale(event) {
  return TICKET_TYPES.filter((type) => typedPrice(event?.[type.priceField]) !== null);
}

export function canReserve(event) {
  return !event.soldOut && typesOnSale(event).length > 0;
}

/** Older tickets were saved as "Early Bird", newer ones as "EARLY_BIRD". */
export function ticketTypeId(type) {
  return String(type || "").trim().toUpperCase().replaceAll(" ", "_");
}

export function ticketTypeLabel(type) {
  return TICKET_TYPES.find((item) => item.id === ticketTypeId(type))?.label || type;
}

export function ticketTypeText(type) {
  return TICKET_TYPES.find((item) => item.id === ticketTypeId(type)).text;
}
