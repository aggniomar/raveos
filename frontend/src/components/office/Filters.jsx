import { useLanguage } from "../../context/LanguageContext.jsx";

/** The search of a list. The children are its other filters: they act as soon as they change. */
export default function Filters({ query, onQuery, onSearch, placeholder, children }) {
  const { t } = useLanguage();
  return (
    <form className="filters" role="search" onSubmit={(event) => { event.preventDefault(); onSearch(); }}>
      <div className="form-field filters-search">
        <input
          type="search"
          aria-label={t("office.search")}
          placeholder={placeholder}
          value={query}
          onChange={(event) => onQuery(event.target.value)}
        />
      </div>
      {children}
      <button className="button" type="submit">{t("office.search")}</button>
    </form>
  );
}

/** A filter with a fixed list of choices: [[value, text]]. The first line is "all". */
export function FilterSelect({ label, all, value, onChange, options }) {
  return (
    <div className="form-field">
      <select aria-label={label} value={value} onChange={(event) => onChange(event.target.value)}>
        <option value="">{all}</option>
        {options.map(([id, text]) => <option key={id} value={id}>{text}</option>)}
      </select>
    </div>
  );
}
