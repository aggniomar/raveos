export function formatDay(iso) {
  if (!iso) {
    return "—";
  }
  const [year, month, day] = String(iso).slice(0, 10).split("-");
  return year && month && day ? `${day}/${month}/${year}` : iso;
}

export function occupiesStock(occupancy) {
  return occupancy?.eventStatus === "PLANNED" || occupancy?.eventStatus === "CONFIRMED";
}

export function reservedOn(item, date, excludeEventId) {
  if (!date) {
    return 0;
  }
  return (item.occupancies || [])
    .filter((occupancy) => occupiesStock(occupancy))
    .filter((occupancy) => occupancy.eventId !== excludeEventId)
    .filter((occupancy) => date >= occupancy.occupiedFrom && date <= occupancy.occupiedTo)
    .reduce((sum, occupancy) => sum + Number(occupancy.quantity || 0), 0);
}

export function availableOn(item, date, excludeEventId) {
  if (item.status === "MAINTENANCE") {
    return 0;
  }
  return Math.max(0, Number(item.quantity || 0) - reservedOn(item, date, excludeEventId));
}

export function occupancyLabel(occupancy) {
  const from = formatDay(occupancy.occupiedFrom);
  const to = formatDay(occupancy.occupiedTo);
  const qty = Number(occupancy.quantity || 0);
  return `Occupied from ${from} to ${to} · ${occupancy.eventName} (${qty} unit${qty === 1 ? "" : "s"})`;
}
