import { useState } from "react";
import { Link } from "react-router-dom";
import { Choice, Field } from "../components/Field.jsx";
import { LANGUAGES } from "../content/language.js";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { defaultPreferences, loadPreferences, savePreferences } from "../utils/uiPreferences.js";

/** The choices are kept in this browser only. */
export default function Settings() {
  const { user } = useAuth();
  const { t, label, language, setLanguage } = useLanguage();
  const toast = useToast();
  const [preferences, setPreferences] = useState(loadPreferences);

  function save(wanted) {
    setPreferences(wanted);
    savePreferences(wanted);
    toast.success(t("officeSettings.saved"));
  }

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.settings")}</h1>
      </header>
      <div className="panels settings-panels">
        <form className="panel glass form" onSubmit={(event) => { event.preventDefault(); save(preferences); }}>
          <h2>{t("officeSettings.display")}</h2>
          <Field
            as="select"
            id="density"
            label={t("officeSettings.density")}
            help={t("officeSettings.densityHelp")}
            value={preferences.density}
            onChange={(event) => setPreferences({ ...preferences, density: event.target.value })}
          >
            <option value="compact">{t("officeSettings.compact")}</option>
            <option value="comfortable">{t("officeSettings.comfortable")}</option>
          </Field>
          <Choice
            id="reduced-motion"
            checked={preferences.reducedMotion}
            onChange={(event) => setPreferences({ ...preferences, reducedMotion: event.target.checked })}
          >
            {t("officeSettings.lessMotion")}
          </Choice>
          <div className="actions">
            <button className="button button-main" type="submit">{t("office.save")}</button>
            <button className="button" type="button" onClick={() => save(defaultPreferences)}>{t("officeSettings.defaults")}</button>
          </div>
        </form>
        <section className="panel glass form">
          <h2>{t("officeSettings.language")}</h2>
          <Field
            as="select"
            id="language"
            label={t("officeSettings.languageLabel")}
            help={t("officeSettings.languageHelp")}
            value={language}
            onChange={(event) => setLanguage(event.target.value)}
          >
            {LANGUAGES.map(({ id, name }) => <option key={id} value={id} lang={id}>{name}</option>)}
          </Field>
        </section>
        <section className="panel glass">
          <h2>{t("nav.account")}</h2>
          <dl className="facts">
            <div><dt>{t("office.name")}</dt><dd>{user.name}</dd></div>
            <div><dt>{t("office.email")}</dt><dd>{user.email}</dd></div>
            <div><dt>{t("officeUsers.role")}</dt><dd>{label("roles", user.role)}</dd></div>
          </dl>
          <Link className="button" to="/privacy-account">{t("officeSettings.accountLink")}</Link>
        </section>
      </div>
    </div>
  );
}
