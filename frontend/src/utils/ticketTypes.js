import { typedPrice } from "./money.js";

export const TICKET_TYPES = [
  { id: "EARLY_BIRD", label: "Early bird", priceField: "earlyBirdPrice", hint: "Best value before the room fills" },
  { id: "STANDARD", label: "Standard", priceField: "standardPrice", hint: "General admission to the floor" },
  { id: "VIP", label: "VIP", priceField: "vipPrice", hint: "Priority entry and a reserved area" },
];

/** Only the ticket types that have a price. */
export function typesOnSale(event) {
  return TICKET_TYPES.filter((type) => typedPrice(event?.[type.priceField]) !== null);
}

/** Older tickets were saved as "Early Bird", newer ones as "EARLY_BIRD". */
export function ticketTypeId(type) {
  return String(type || "").trim().toUpperCase().replaceAll(" ", "_");
}

export function ticketTypeLabel(type) {
  return TICKET_TYPES.find((item) => item.id === ticketTypeId(type))?.label || type;
}
