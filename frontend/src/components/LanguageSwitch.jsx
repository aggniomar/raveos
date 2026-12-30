import { LANGUAGES } from "../content/language.js";
import { useLanguage } from "../context/LanguageContext.jsx";

export default function LanguageSwitch() {
  const { language, setLanguage, t } = useLanguage();

  return (
    <div className="lang" role="group" aria-label={t("common.language")}>
      {LANGUAGES.map(({ id, short, name }) => (
        <button key={id} type="button" lang={id} aria-label={name} aria-pressed={id === language} onClick={() => setLanguage(id)}>
          {short}
        </button>
      ))}
    </div>
  );
}
