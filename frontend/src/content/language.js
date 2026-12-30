import en from "./en.json";
import fr from "./fr.json";
import serverErrorsFr from "./serverErrors.fr.json";
import serverPatternsFr from "./serverPatterns.fr.json";

const TEXTS = { en, fr };
const KEY = "raveos_language";

export const LANGUAGES = [
  { id: "en", short: "EN", name: "English" },
  { id: "fr", short: "FR", name: "Français" },
];

/** English, unless the visitor chose French before. */
export function savedLanguage() {
  return localStorage.getItem(KEY) === "fr" ? "fr" : "en";
}

export function saveLanguage(language) {
  localStorage.setItem(KEY, language);
}

/** textIn("fr", "common.fromPrice", { price: "100 DH" }). A placeholder without a value stays as it is. */
export function textIn(language, path, values = {}) {
  const text = path.split(".").reduce((group, key) => group?.[key], TEXTS[language]);
  if (typeof text !== "string") {
    throw new Error(`No text called ${path}`);
  }
  return text.replace(/\{(\w+)\}/g, (placeholder, name) => values[name] ?? placeholder);
}

/** The word for a value of the server: labelIn("fr", "ticketStatus", "VALID"). An unknown value stays as it is. */
export function labelIn(language, group, value) {
  return TEXTS[language][group][value] ?? value;
}

/** What the server says, in the chosen language. It only speaks English: an unknown message gives the text of the page. */
export function serverErrorIn(language, error, fallback) {
  const { message, details } = error?.response?.data ?? {};
  if (!message || details?.length > 0) {
    return fallback;
  }
  return language === "fr" ? inFrench(message) ?? fallback : message;
}

/** The title of an activity, which the server writes in English. An unknown one stays as it is. */
export function serverTextIn(language, text) {
  return language === "fr" ? inFrench(text) ?? text : text;
}

// "Cancelled event "{name}"" becomes an expression that finds the name in the message of the server.
const PATTERNS = Object.entries(serverPatternsFr).map(([english, french]) => ({
  french,
  expression: new RegExp(`^${english.replace(/[.*+?^$()|[\]\\]/g, "\\$&").replace(/\{(\w+)\}/g, "(?<$1>.+)")}$`),
}));

function inFrench(message) {
  if (Object.hasOwn(serverErrorsFr, message)) {
    return serverErrorsFr[message];
  }
  for (const { expression, french } of PATTERNS) {
    const found = expression.exec(message);
    if (found) {
      return french.replace(/\{(\w+)\}/g, (_, name) => found.groups[name]);
    }
  }
  return undefined;
}
