import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { isCustomerRole } from "../routes/access.js";

export default function RoleLanding() {
  const { role } = useAuth();
  return <Navigate to={isCustomerRole(role) ? "/home" : "/dashboard"} replace />;
}
