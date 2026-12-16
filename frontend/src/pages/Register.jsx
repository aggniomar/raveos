import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { register as registerRequest } from "../services/authService.js";
import { getErrorMessage } from "../services/api.js";
import { landingPath } from "../routes/access.js";
import BrandLogo from "../components/BrandLogo.jsx";

export default function Register() {
  const { isAuthenticated, role } = useAuth();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  if (isAuthenticated) {
    return <Navigate to={landingPath(null, role)} replace />;
  }

  async function onSubmit(values) {
    try {
      const result = await registerRequest(values);
      toast.success(result.message || "Account created. You can now sign in.");
      reset();
    } catch (err) {
      toast.error(getErrorMessage(err, "Registration failed"));
    }
  }

  return (
    <div className="auth-layout">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <BrandLogo variant="auth" showWordmark subtitle="Become a raver" />
        <h1>Create your account</h1>
        <p className="subtitle">Discover upcoming events and request an artist for your own celebration.</p>
        <div className="field">
          <label>Name</label>
          <input {...register("name", { required: "Name is required", minLength: 2 })} />
          {errors.name && <small className="error">Name is required</small>}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>Email</label>
          <input type="email" {...register("email", { required: "Email is required" })} />
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label>Password</label>
          <input type="password" {...register("password", { required: true, minLength: 8 })} />
          {errors.password && <small className="error">Minimum 8 characters</small>}
        </div>
        <label className="consent-row">
          <input
            type="checkbox"
            {...register("privacyAcknowledged", { required: "You must acknowledge the Privacy Policy" })}
          />
          <span>I have read and acknowledge the <Link to="/privacy" target="_blank">Privacy Policy</Link>.</span>
        </label>
        {errors.privacyAcknowledged && <small className="error">{errors.privacyAcknowledged.message}</small>}
        <label className="consent-row optional">
          <input type="checkbox" {...register("marketingConsent")} />
          <span>Send me optional news and event announcements. I can withdraw this consent at any time.</span>
        </label>
        <button className="btn" type="submit" disabled={isSubmitting} style={{ width: "100%", marginTop: 18 }}>
          {isSubmitting ? "Creating..." : "Create account"}
        </button>
        <p className="subtitle" style={{ marginTop: 16 }}>
          Already have an account? <Link to="/login">Sign in</Link>
        </p>
        <p className="auth-legal"><Link to="/privacy">Privacy Policy</Link></p>
      </form>
    </div>
  );
}
