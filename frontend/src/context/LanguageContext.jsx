import { createContext, useContext, useEffect, useMemo, useState } from "react";
import { savedLanguage, saveLanguage, serverErrorIn, textIn } from "../content/language.js";
import { formatDay, formatMoment, formatNight } from "../utils/clubTime.js";
import { fromPrice, money, ticketPrice } from "../utils/money.js";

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
    serverError: (error, fallback) => serverErrorIn(language, error, fallback),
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
