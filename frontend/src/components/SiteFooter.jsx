import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext.jsx";
import { INSTAGRAM } from "../data/club.js";

export default function SiteFooter() {
  const { t } = useLanguage();

  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <Link className="logo" to="/home">
          <img src="/logo-white.webp" alt={t("common.clubName")} width="640" height="160" />
        </Link>
        <Link className="text-link" to="/join-party">{t("nav.nights")}</Link>
        <Link className="text-link" to="/book-artist">{t("nav.artists")}</Link>
        <a className="text-link" href={INSTAGRAM}>{t("footer.instagram")}</a>
        <Link className="text-link" to="/privacy">{t("footer.privacy")}</Link>
      </div>
    </footer>
  );
}
