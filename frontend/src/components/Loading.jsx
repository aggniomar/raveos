import { useLanguage } from "../context/LanguageContext.jsx";

export default function Loading({ label }) {
  const { t } = useLanguage();
  return <div className="loading" role="status">{label || t("common.loading")}</div>;
}
