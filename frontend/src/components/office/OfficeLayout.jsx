import { Suspense, useEffect, useRef, useState } from "react";
import { Link, NavLink, Outlet } from "react-router-dom";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { canAccess, isStaffRole } from "../../routes/access.js";
import { applyPreferences, loadPreferences } from "../../utils/uiPreferences.js";
import LanguageSwitch from "../LanguageSwitch.jsx";
import Loading from "../Loading.jsx";
import SiteLayout from "../SiteLayout.jsx";
import OfficeSearch from "./OfficeSearch.jsx";

const PAGES = [
  [["/dashboard", "office.dashboard"]],
  [["/reservations", "office.reservations"], ["/tickets", "office.tickets"]],
  [["/events", "office.events"], ["/calendar", "office.calendar"], ["/equipment", "office.equipment"]],
  [["/artists", "office.artists"], ["/artist-applications", "office.applications"], ["/bookings", "office.bookings"]],
  [["/activity", "office.activity"], ["/users", "office.users"], ["/settings", "office.settings"]],
];

/** Around every page of the back office. An artist has only one page here, and keeps the look of the public site. */
export default function OfficeLayout() {
  const { role, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const menu = useRef(null);
  const [searching, setSearching] = useState(false);
  const isTeam = isStaffRole(role);

  useEffect(() => {
    applyPreferences(loadPreferences());
  }, []);

  useEffect(() => {
    if (!isTeam) {
      return undefined;
    }
    function openSearch(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        setSearching(true);
      }
    }
    window.addEventListener("keydown", openSearch);
    return () => window.removeEventListener("keydown", openSearch);
  }, [isTeam]);

  if (isAuthenticated && !isTeam) {
    return <SiteLayout />;
  }

  // A click beside the menu lands on the dialog itself.
  function closeMenu(event) {
    if (event.target === menu.current || event.target.closest("a, .menu-close, .office-search-button")) {
      menu.current.close();
    }
  }

  const links = <OfficeLinks onSearch={() => setSearching(true)} />;

  return (
    <div className="site office">
      <a className="skip-link" href="#main">{t("common.skipToContent")}</a>
      <aside className="office-side glass">
        <Logo />
        {links}
      </aside>
      <header className="site-header office-bar glass">
        <Logo />
        <button type="button" className="text-link" aria-haspopup="dialog" onClick={() => menu.current.showModal()}>
          {t("common.menu")}
        </button>
      </header>
      <dialog className="menu office-menu glass" aria-label={t("common.menu")} ref={menu} onClick={closeMenu}>
        <button type="button" className="text-link menu-close">{t("common.close")}</button>
        {links}
      </dialog>
      <main id="main">
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      {searching && <OfficeSearch onClose={() => setSearching(false)} />}
    </div>
  );
}

function Logo() {
  const { t } = useLanguage();
  return (
    <Link className="logo" to="/home">
      <img src="/logo-white.webp" alt={t("common.clubName")} width="640" height="160" />
    </Link>
  );
}

function OfficeLinks({ onSearch }) {
  const { t, label } = useLanguage();
  const { user, role, logout } = useAuth();

  return (
    <>
      <nav className="office-nav" aria-label={t("nav.backOffice")}>
        <button type="button" className="office-link office-search-button" aria-haspopup="dialog" onClick={onSearch}>
          {t("office.search")}
          <kbd>Ctrl K</kbd>
        </button>
        {PAGES.map((group) => {
          const open = group.filter(([path]) => canAccess(path, role));
          return open.length > 0 && (
            <ul key={group[0][0]}>
              {open.map(([path, text]) => (
                <li key={path}><NavLink className="office-link" to={path}>{t(text)}</NavLink></li>
              ))}
            </ul>
          );
        })}
      </nav>
      <div className="office-person">
        <Link className="office-link" to="/privacy-account">
          <span>
            <strong>{user?.name}</strong>
            <small>{label("roles", role)}</small>
          </span>
        </Link>
        <div className="office-person-actions">
          <button type="button" className="text-link" onClick={logout}>{t("nav.signOut")}</button>
          <LanguageSwitch />
        </div>
      </div>
    </>
  );
}
