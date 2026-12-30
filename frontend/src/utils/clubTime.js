import { textIn } from "../content/language.js";

// Dates and times are compared as text, "2027-03-12T22:00", always in Morocco time.
const CLUB_CLOCK = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Africa/Casablanca",
  dateStyle: "short",
  timeStyle: "short",
});

const DAY_STYLE = { dateStyle: "long", timeZone: "UTC" };
const MOMENT_STYLE = { dateStyle: "long", timeStyle: "short", timeZone: "Africa/Casablanca" };
const NIGHT_STYLE = { weekday: "long", day: "numeric", month: "long", timeZone: "UTC" };
const MONTH_STYLE = { month: "short", year: "numeric", timeZone: "UTC" };
const DAY = { en: new Intl.DateTimeFormat("en-GB", DAY_STYLE), fr: new Intl.DateTimeFormat("fr", DAY_STYLE) };
const MOMENT = { en: new Intl.DateTimeFormat("en-GB", MOMENT_STYLE), fr: new Intl.DateTimeFormat("fr", MOMENT_STYLE) };
const NIGHT = { en: new Intl.DateTimeFormat("en-GB", NIGHT_STYLE), fr: new Intl.DateTimeFormat("fr", NIGHT_STYLE) };

/** "2027-03-12" as "12 March 2027" or "12 mars 2027". */
export function formatDay(date, language = "en") {
  return date ? DAY[language].format(new Date(`${date}T00:00:00Z`)) : textIn(language, "common.dateToCome");
}

/** The start of a night: "Friday 12 March, 22:00" or "Vendredi 12 mars, 22:00". */
export function formatNight({ date, startTime }, language = "en") {
  const day = NIGHT[language].format(new Date(`${date}T00:00:00Z`)).replace(",", "");
  const text = day[0].toUpperCase() + day.slice(1);
  return startTime ? `${text}, ${startTime.slice(0, 5)}` : text;
}

/** A moment sent by the server, in Morocco time. */
export function formatMoment(instant, language = "en") {
  return MOMENT[language].format(new Date(instant));
}

/** "Dec 2026", as the server writes it, in the chosen language. */
export function formatMonth(label, language = "en") {
  const month = new Date(`1 ${label} UTC`);
  return Number.isNaN(month.getTime()) ? label : new Intl.DateTimeFormat(language, MONTH_STYLE).format(month);
}

/** The day of a moment, in Morocco: "2027-03-12". */
export function clubDay(instant) {
  return CLUB_CLOCK.format(new Date(instant)).slice(0, 10);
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
