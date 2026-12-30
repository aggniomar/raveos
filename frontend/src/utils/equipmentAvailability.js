export function occupiesStock(occupancy) {
  return occupancy?.eventStatus === "PLANNED" || occupancy?.eventStatus === "CONFIRMED";
}

// Equipment stays with one event for its whole date, and until that event ends.
function needsSameTime(occupancy, slot) {
  const startsAt = occupancy.startsAt.slice(0, 16);
  const endsAt = occupancy.endsAt.slice(0, 16);
  return startsAt.slice(0, 10) === slot.date || (startsAt < slot.endsAt && slot.startsAt < endsAt);
}

export function reservedOn(item, slot, excludeEventId) {
  return (item.occupancies || [])
    .filter((occupancy) => occupiesStock(occupancy))
    .filter((occupancy) => occupancy.eventId !== excludeEventId)
    .filter((occupancy) => needsSameTime(occupancy, slot))
    .reduce((sum, occupancy) => sum + Number(occupancy.quantity || 0), 0);
}

export function availableOn(item, slot, excludeEventId) {
  if (item.status === "MAINTENANCE") {
    return 0;
  }
  return Math.max(0, Number(item.quantity || 0) - reservedOn(item, slot, excludeEventId));
}
