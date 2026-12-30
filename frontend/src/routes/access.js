// Open to everyone, signed in or not.
const PUBLIC_PATHS = ["/home", "/book-artist", "/join-party", "/reservation"];
const PUBLIC_PREFIX = "/reserve/";

export const ROUTE_ROLES = {
  "/privacy-account": ["ADMIN", "MANAGER", "STAFF", "ARTIST", "USER"],
  "/dashboard": ["ADMIN", "MANAGER", "STAFF"],
  "/events": ["ADMIN", "MANAGER", "STAFF"],
  "/calendar": ["ADMIN", "MANAGER", "STAFF"],
  "/activity": ["ADMIN", "MANAGER"],
  "/artists": ["ADMIN", "MANAGER", "STAFF"],
  "/artist-applications": ["ADMIN", "MANAGER", "STAFF"],
  "/equipment": ["ADMIN", "MANAGER", "STAFF"],
  "/bookings": ["ADMIN", "MANAGER", "STAFF", "ARTIST"],
  "/reservations": ["ADMIN", "MANAGER", "STAFF"],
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
  if (PUBLIC_PATHS.includes(clean) || clean.startsWith(PUBLIC_PREFIX)) {
    return true;
  }
  const required = ROUTE_ROLES[clean];
  return Boolean(required?.includes(role));
}

export function isCustomerRole(role) {
  return CUSTOMER_ROLES.includes(role);
}

export function isStaffRole(role) {
  return Boolean(role) && !isCustomerRole(role);
}

export function landingPath(from, role) {
  if (canAccess(from, role)) {
    return from;
  }
  return isStaffRole(role) ? "/dashboard" : "/home";
}
