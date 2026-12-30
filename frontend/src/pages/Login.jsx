import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { landingPath } from "../routes/access.js";
import { getErrorMessage } from "../services/api.js";
import BrandLogo from "../components/BrandLogo.jsx";

export default function Login() {
  const { login, isAuthenticated, role } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  if (isAuthenticated) {
    return <Navigate to={landingPath(location.state?.from, role)} replace />;
  }

  async function onSubmit(values) {
    try {
      const user = await login(values);
      navigate(landingPath(location.state?.from, user?.role), { replace: true });
    } catch (err) {
      toast.error(getErrorMessage(err, "Invalid email or password"));
    }
  }

  return (
    <div className="auth-layout">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <BrandLogo variant="auth" showWordmark subtitle="Events and artist bookings" />
        <h1>Welcome back</h1>
        <p className="subtitle">Sign in to access your RaveOS workspace.</p>
        <div className="field">
          <label htmlFor="email">Email</label>
          <input id="email" type="email" {...register("email", { required: "Email is required" })} />
          {errors.email && <small className="error">{errors.email.message}</small>}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="password">Password</label>
          <input id="password" type="password" {...register("password", { required: "Password is required" })} />
          {errors.password && <small className="error">{errors.password.message}</small>}
        </div>
        <button className="btn" type="submit" disabled={isSubmitting} style={{ width: "100%", marginTop: 18 }}>
          {isSubmitting ? "Signing in..." : "Sign in"}
        </button>
        <p className="subtitle" style={{ marginTop: 16 }}>
          New to RaveOS? <Link to="/register">Create an account</Link>
        </p>
        <p className="auth-legal"><Link to="/privacy">Privacy Policy</Link></p>
      </form>
    </div>
  );
}
