import { useLocation } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import GlobalSearch from "./GlobalSearch.jsx";
import StatusBadge from "./StatusBadge.jsx";
import CustomerNotifications from "./CustomerNotifications.jsx";
import { isCustomerRole } from "../routes/access.js";

const titles = {
  "/home": "Discover",
  "/book-artist": "Book an artist",
  "/join-party": "Join a party",
  "/dashboard": "Dashboard",
  "/events": "Events",
  "/calendar": "Calendar",
  "/activity": "Activity",
  "/artists": "Artists",
  "/artist-applications": "Artist applications",
  "/equipment": "Equipment",
  "/bookings": "Bookings",
  "/tickets": "Tickets",
  "/users": "Users",
  "/settings": "System settings",
  "/privacy-account": "Privacy & account",
  "/unauthorized": "Access denied",
};

export default function Navbar() {
  const { user, role, logout } = useAuth();
  const location = useLocation();
  const title = location.pathname === "/bookings" && role === "ARTIST"
    ? "My booking requests"
    : titles[location.pathname] || "RaveOS";
  const initials = (user?.name || "R").split(" ").map((part) => part[0]).join("").slice(0, 2).toUpperCase();

  return (
    <header className="navbar">
      <div className="breadcrumb">
        <span>{isCustomerRole(role) ? (role === "ARTIST" ? "Artist desk" : "Explore") : "Dashboard"}</span>
        <b>›</b>
        <strong>{title}</strong>
      </div>
      {!isCustomerRole(role) && <GlobalSearch />}
      <div className="user-chip">
        <StatusBadge value={user?.role} />
        <div className="avatar">{initials}</div>
        <button className="navbar-logout" type="button" onClick={logout}>Logout</button>
      </div>
      {isCustomerRole(role) && <CustomerNotifications />}
    </header>
  );
}
