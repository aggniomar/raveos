import { useLanguage } from "../../context/LanguageContext.jsx";

/** For a list from usePagedList. Nothing when everything fits on one page. */
export default function Pager({ list }) {
  const { t } = useLanguage();
  const { page, size, total, goTo } = list;
  if (total <= size) {
    return null;
  }
  return (
    <nav className="office-pager" aria-label={t("office.pages")}>
      <button className="button" type="button" disabled={page === 0} onClick={() => goTo(page - 1)}>{t("office.previous")}</button>
      <span>{t("office.pageOf", { from: page * size + 1, to: Math.min(total, (page + 1) * size), total })}</span>
      <button className="button" type="button" disabled={(page + 1) * size >= total} onClick={() => goTo(page + 1)}>{t("office.next")}</button>
    </nav>
  );
}
