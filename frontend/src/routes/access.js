export const ROUTE_ROLES = {
  "/home": ["ADMIN", "MANAGER", "STAFF", "ARTIST", "USER"],
  "/book-artist": ["ADMIN", "MANAGER", "STAFF", "ARTIST", "USER"],
  "/join-party": ["ADMIN", "MANAGER", "STAFF", "ARTIST", "USER"],
  "/privacy-account": ["ADMIN", "MANAGER", "STAFF", "ARTIST", "USER"],
  "/dashboard": ["ADMIN", "MANAGER", "STAFF"],
  "/events": ["ADMIN", "MANAGER", "STAFF"],
  "/calendar": ["ADMIN", "MANAGER", "STAFF"],
  "/activity": ["ADMIN", "MANAGER"],
  "/artists": ["ADMIN", "MANAGER", "STAFF"],
  "/artist-applications": ["ADMIN", "MANAGER", "STAFF"],
  "/equipment": ["ADMIN", "MANAGER", "STAFF"],
  "/bookings": ["ADMIN", "MANAGER", "STAFF", "ARTIST"],
  "/tickets": ["ADMIN", "MANAGER", "STAFF"],
  "/settings": ["ADMIN", "MANAGER", "STAFF"],
  "/users": ["ADMIN"],
};

const AUTH_PATHS = ["/login", "/register", "/unauthorized"];
const CUSTOMER_ROLES = ["USER", "ARTIST"];

export function canAccess(path, role) {
  if (!path || !path.startsWith("/")) {
    return false;
  }
  const clean = path.split("?")[0];
  if (AUTH_PATHS.includes(clean)) {
    return false;
  }
  const required = ROUTE_ROLES[clean];
  return Boolean(required?.includes(role));
}

export function isCustomerRole(role) {
  return CUSTOMER_ROLES.includes(role);
}

export function landingPath(from, role) {
  if (canAccess(from, role)) {
    return from;
  }
  return isCustomerRole(role) ? "/home" : "/dashboard";
}
