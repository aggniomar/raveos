import { Link } from "react-router-dom";
import FadeIn from "../components/FadeIn.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { isCustomerRole } from "../routes/access.js";

export default function Unauthorized() {
  const { role } = useAuth();
  const { t } = useLanguage();

  return (
    <div className="page">
      <FadeIn as="header" className="page-head">
        <h1>{t("noAccess.title")}</h1>
        <p className="lead">{t("noAccess.text")}</p>
        <Link className="button button-main" to={isCustomerRole(role) ? "/home" : "/dashboard"}>
          {t("noAccess.back")}
        </Link>
      </FadeIn>
    </div>
  );
}
