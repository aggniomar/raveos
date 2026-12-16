import { Link } from "react-router-dom";
import { useAuth } from "../context/AuthContext.jsx";
import { isCustomerRole } from "../routes/access.js";

export default function Unauthorized() {
  const { role } = useAuth();
  const home = isCustomerRole(role) ? "/home" : "/dashboard";

  return (
    <div className="card" style={{ padding: 24 }}>
      <h1 className="page-title">Access denied</h1>
      <p className="subtitle">Your role does not allow this action. Backend authorization also blocks the API.</p>
      <Link className="btn" to={home} style={{ display: "inline-block", marginTop: 16 }}>
        Back to {isCustomerRole(role) ? "Discover" : "dashboard"}
      </Link>
    </div>
  );
}
