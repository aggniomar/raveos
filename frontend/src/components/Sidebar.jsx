import { NavLink } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { canAccess, isStaffRole } from "../routes/access.js";
import { Icon } from "./icons.jsx";
import BrandLogo from "./BrandLogo.jsx";

const customerLinks = [
  { to: "/home", text: "nav.home", icon: "events" },
  { to: "/book-artist", text: "nav.artists", icon: "artists" },
  { to: "/join-party", text: "nav.nights", icon: "tickets" },
];

const mainLinks = [
  { to: "/dashboard", label: "Dashboard", icon: "dashboard" },
  { to: "/events", label: "Events", icon: "events" },
  { to: "/calendar", label: "Calendar", icon: "calendar" },
  { to: "/artists", label: "Artists", icon: "artists" },
  { to: "/artist-applications", label: "Artist applications", icon: "users" },
  { to: "/equipment", label: "Equipment", icon: "equipment" },
  { to: "/bookings", label: "Bookings", icon: "bookings" },
  { to: "/reservations", label: "Reservations", icon: "tickets" },
  { to: "/tickets", label: "Tickets", icon: "tickets" },
];

const artistLinks = [
  { to: "/bookings", label: "My booking requests", icon: "bookings" },
  { to: "/book-artist", label: "My services", icon: "artists" },
];

const managementLinks = [
  { to: "/activity", label: "Activity", icon: "activity" },
  { to: "/users", label: "Users", icon: "users" },
];

function NavGroup({ title, links, role }) {
  const available = links.filter((link) => canAccess(link.to, role));
  if (available.length === 0) {
    return null;
  }
  return (
    <div className="sidebar-group">
      <div className="nav-section">{title}</div>
      <div className="nav-links">
        {available.map((link) => (
          <NavLink key={link.to} to={link.to} title={link.label} aria-label={link.label}>
            <Icon name={link.icon} />
            <span>{link.label}</span>
          </NavLink>
        ))}
      </div>
    </div>
  );
}

export default function Sidebar() {
  const { role, user, isAuthenticated } = useAuth();
  const { t } = useLanguage();

  return (
    <aside className="sidebar">
      <BrandLogo variant="sidebar" to="/home" showWordmark subtitle="Event management" />
      <nav>
        <NavGroup title="Explore" links={customerLinks.map((link) => ({ ...link, label: t(link.text) }))} role={role} />
        {role === "ARTIST" && <NavGroup title="Artist desk" links={artistLinks} role={role} />}
        {isStaffRole(role) && <NavGroup title="Main menu" links={mainLinks} role={role} />}
        {isStaffRole(role) && <NavGroup title="Management" links={managementLinks} role={role} />}
      </nav>
      {isAuthenticated && (
        <>
          <div className="sidebar-settings">
            <div className="nav-section">Settings</div>
            <div className="nav-links">
              {isStaffRole(role) && (
                <NavLink to="/settings" title="System settings" aria-label="System settings">
                  <Icon name="settings" />
                  <span>System settings</span>
                </NavLink>
              )}
              <NavLink to="/privacy-account" title={t("nav.account")}>
                <Icon name="privacy" />
                <span>{t("nav.account")}</span>
              </NavLink>
            </div>
          </div>
          <div className="sidebar-footer">
            <div className="sidebar-avatar">{(user?.name || "R").slice(0, 1).toUpperCase()}</div>
            <div>
              <strong>{user?.name}</strong>
              <small>{role}</small>
            </div>
            <Icon name="chevron" />
          </div>
        </>
      )}
    </aside>
  );
}
