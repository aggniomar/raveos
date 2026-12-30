import { useRef } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { isCustomerRole, isStaffRole } from "../routes/access.js";
import CustomerNotifications from "./CustomerNotifications.jsx";
import LanguageSwitch from "./LanguageSwitch.jsx";

/** On every new page, just inside class="site". The page needs a <main id="main">. */
export default function SiteHeader() {
  const { t } = useLanguage();
  const { isAuthenticated, role } = useAuth();
  const menu = useRef(null);

  // A click beside the menu lands on the dialog itself.
  function closeMenu(event) {
    if (event.target === menu.current || event.target.closest("a, .menu-close")) {
      menu.current.close();
    }
  }

  return (
    <>
      <a className="skip-link" href="#main">{t("common.skipToContent")}</a>
      <header className="site-header glass">
        <Link className="logo" to="/home">
          <img src="/logo-white.webp" alt={t("common.clubName")} width="640" height="160" />
        </Link>
        <nav className="nav" aria-label={t("common.menu")}>
          <PageLinks />
        </nav>
        <div className="header-side">
          <LanguageSwitch />
          <SessionLinks />
        </div>
        <button type="button" className="text-link menu-button" aria-haspopup="dialog" onClick={() => menu.current.showModal()}>
          {t("common.menu")}
        </button>
      </header>
      <dialog className="menu glass" aria-label={t("common.menu")} ref={menu} onClick={closeMenu}>
        <button type="button" className="text-link menu-close">{t("common.close")}</button>
        <nav>
          <PageLinks />
          <SessionLinks />
          <LanguageSwitch />
        </nav>
      </dialog>
      {isAuthenticated && isCustomerRole(role) && <CustomerNotifications />}
    </>
  );
}

function PageLinks() {
  const { t } = useLanguage();
  return (
    <>
      <Link className="text-link" to="/join-party">{t("nav.nights")}</Link>
      <Link className="text-link" to="/book-artist">{t("nav.artists")}</Link>
    </>
  );
}

function SessionLinks() {
  const { t } = useLanguage();
  const { isAuthenticated, role, logout } = useAuth();

  if (!isAuthenticated) {
    return (
      <Link className="text-link" to="/login" state={{ from: "/home" }}>
        {t("nav.signIn")}
      </Link>
    );
  }

  return (
    <>
      {role === "ARTIST" && <Link className="text-link" to="/bookings">{t("nav.requests")}</Link>}
      <Link className="text-link" to={isStaffRole(role) ? "/dashboard" : "/privacy-account"}>
        {isStaffRole(role) ? t("nav.backOffice") : t("nav.account")}
      </Link>
      <button type="button" className="text-link" onClick={logout}>
        {t("nav.signOut")}
      </button>
    </>
  );
}
