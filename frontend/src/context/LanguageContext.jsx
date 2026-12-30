import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { labelIn, savedLanguage, saveLanguage, serverErrorIn, serverTextIn, textIn } from "../content/language.js";
import { formatDay, formatMoment, formatNight } from "../utils/clubTime.js";
import { fromPrice, money, number, ticketPrice } from "../utils/money.js";

const LanguageContext = createContext(null);

export function LanguageProvider({ children }) {
  const [language, setLanguage] = useState(savedLanguage);

  useEffect(() => {
    document.documentElement.lang = language;
    saveLanguage(language);
  }, [language]);

  // Everything a page shows in the chosen language comes from here.
  const value = useMemo(() => ({
    language,
    setLanguage,
    t: (path, values) => textIn(language, path, values),
    label: (group, value) => labelIn(language, group, value),
    serverError: (error, fallback) => serverErrorIn(language, error, fallback),
    serverText: (text) => serverTextIn(language, text),
    number: (value) => number(value, language),
    money: (amount) => money(amount, language),
    ticketPrice: (price) => ticketPrice(price, language),
    fromPrice: (event) => fromPrice(event, language),
    formatDay: (date) => formatDay(date, language),
    formatNight: (event) => formatNight(event, language),
    formatMoment: (instant) => formatMoment(instant, language),
  }), [language]);

  return <LanguageContext.Provider value={value}>{children}</LanguageContext.Provider>;
}

export function useLanguage() {
  const context = useContext(LanguageContext);
  if (!context) {
    throw new Error("useLanguage must be used within LanguageProvider");
  }
  return context;
}
