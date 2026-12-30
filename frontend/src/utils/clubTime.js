// Dates and times are compared as text, "2027-03-12T22:00", always in Morocco time.
const CLUB_CLOCK = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Casablanca",
  dateStyle: "short",
  timeStyle: "short",
});

const DAY = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "UTC" });
const MOMENT = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Casablanca" });

/** "2027-03-12" as "12 March 2027". */
export function formatDay(date) {
  return date ? DAY.format(new Date(`${date}T00:00:00Z`)) : "Date to be announced";
}

/** A moment sent by the server, in Morocco time. */
export function formatMoment(instant) {
  return MOMENT.format(new Date(instant));
}

export function clubNow() {
  return CLUB_CLOCK.format(new Date()).replace(" ", "T");
}

export function clubToday() {
  return clubNow().slice(0, 10);
}

function nextDay(date) {
  const day = new Date(`${date}T00:00:00Z`);
  day.setUTCDate(day.getUTCDate() + 1);
  return day.toISOString().slice(0, 10);
}

export function endsNextDay({ startTime, endTime }) {
  return Boolean(startTime && endTime) && endTime.slice(0, 5) < startTime.slice(0, 5);
}

/** Same rule as Event.java: an end that is not after the start is on the next day. */
export function eventSlot({ date, startTime, endTime }) {
  if (!startTime || !endTime) {
    return { date, startsAt: `${date}T${startTime?.slice(0, 5) || "00:00"}`, endsAt: `${nextDay(date)}T00:00` };
  }
  const start = startTime.slice(0, 5);
  const end = endTime.slice(0, 5);
  return {
    date,
    startsAt: `${date}T${start}`,
    endsAt: `${end > start ? date : nextDay(date)}T${end}`,
  };
}

export function hasEnded(event, now = clubNow()) {
  return eventSlot(event).endsAt <= now;
}
