import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { isCustomerRole } from "../routes/access.js";

export default function Unauthorized() {
  const { role } = useAuth();
  const { language, t } = useLanguage();
  const home = isCustomerRole(role) ? "/home" : "/dashboard";

  return (
    <div className="card" lang={language} style={{ padding: 24 }}>
      <h1 className="page-title">{t("noAccess.title")}</h1>
      <p className="subtitle">{t("noAccess.text")}</p>
      <Link className="btn" to={home} style={{ display: "inline-block", marginTop: 16 }}>
        {t("noAccess.back")}
      </Link>
    </div>
  );
}
