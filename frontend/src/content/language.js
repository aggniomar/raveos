import en from "./en.json";
import fr from "./fr.json";
import serverErrorsFr from "./serverErrors.fr.json";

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

/** What the server says, in the chosen language. It only speaks English: an unknown message gives the text of the page. */
export function serverErrorIn(language, error, fallback) {
  const { message, details } = error?.response?.data ?? {};
  if (!message || details?.length > 0) {
    return fallback;
  }
  return language === "fr" ? serverErrorsFr[message] ?? fallback : message;
}
