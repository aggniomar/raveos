import { useLanguage } from "../../context/LanguageContext.jsx";
import Loading from "../Loading.jsx";

/** Loading, error or empty. The children are shown only when there is something to show. */
export default function ListState({ loading, error, onRetry, empty, children }) {
  const { t, serverError } = useLanguage();
  if (loading) {
    return <Loading />;
  }
  if (error) {
    return (
      <div className="notice" role="alert">
        <p>{serverError(error, t("office.loadError"))}</p>
        <button type="button" className="button" onClick={onRetry}>{t("common.tryAgain")}</button>
      </div>
    );
  }
  return empty ? <p className="notice">{empty}</p> : children;
}
