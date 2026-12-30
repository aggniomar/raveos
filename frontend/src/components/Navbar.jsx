import { Link, useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import GlobalSearch from "./GlobalSearch.jsx";
import LanguageSwitch from "./LanguageSwitch.jsx";
import StatusBadge from "./StatusBadge.jsx";
import CustomerNotifications from "./CustomerNotifications.jsx";
import { isCustomerRole, isStaffRole } from "../routes/access.js";

const publicTitles = {
  "/home": "nav.home",
  "/book-artist": "nav.artists",
  "/join-party": "nav.nights",
  "/privacy-account": "nav.account",
  "/unauthorized": "noAccess.title",
};

const titles = {
  "/dashboard": "Dashboard",
  "/events": "Events",
  "/calendar": "Calendar",
  "/activity": "Activity",
  "/artists": "Artists",
  "/artist-applications": "Artist applications",
  "/equipment": "Equipment",
  "/bookings": "Bookings",
  "/reservations": "Reservations",
  "/reservation": "Your reservation",
  "/tickets": "Tickets",
  "/users": "Users",
  "/settings": "System settings",
};

export default function Navbar() {
  const { user, role, logout, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const location = useLocation();
  const publicTitle = publicTitles[location.pathname] || (location.pathname.startsWith("/reserve/") && "reserve.title");
  const staffTitle = location.pathname === "/bookings" && role === "ARTIST"
    ? "My booking requests"
    : titles[location.pathname] || "RaveOS";
  const initials = (user?.name || "R").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="navbar">
      <div className="breadcrumb">
        <span>{isStaffRole(role) ? "Dashboard" : role === "ARTIST" ? "Artist desk" : "Explore"}</span>
        <b>›</b>
        <strong>{publicTitle ? t(publicTitle) : staffTitle}</strong>
      </div>
      {isStaffRole(role) && <GlobalSearch />}
      <LanguageSwitch />
      {isAuthenticated ? (
        <div className="user-chip">
          <StatusBadge value={user.role} />
          <div className="avatar">{initials}</div>
          <button className="navbar-logout" type="button" onClick={logout}>{t("nav.signOut")}</button>
        </div>
      ) : (
        <div className="user-chip">
          <Link className="btn secondary" to="/login" state={{ from: location.pathname }}>{t("nav.signIn")}</Link>
        </div>
      )}
      {isAuthenticated && isCustomerRole(role) && <CustomerNotifications />}
    </header>
  );
}
