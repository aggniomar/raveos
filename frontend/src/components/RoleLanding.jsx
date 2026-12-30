import { Navigate } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { landingPath } from "../routes/access.js";

export default function RoleLanding() {
  const { role } = useAuth();
  return <Navigate to={landingPath(null, role)} replace />;
}
