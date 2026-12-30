import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { landingPath } from "../routes/access.js";
import BrandLogo from "../components/BrandLogo.jsx";
import LanguageSwitch from "../components/LanguageSwitch.jsx";

export default function Login() {
  const { login, isAuthenticated, role } = useAuth();
  const { t, serverError } = useLanguage();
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
      toast.error(serverError(err, t("common.genericError")));
    }
  }

  return (
    <div className="auth-layout">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <LanguageSwitch />
        <BrandLogo variant="auth" showWordmark />
        <h1>{t("login.title")}</h1>
        <p className="subtitle">{t("login.intro")}</p>
        <div className="field">
          <label htmlFor="email">{t("login.email")}</label>
          <input id="email" type="email" {...register("email", { required: true })} />
          {errors.email && <small className="error">{t("login.emailError")}</small>}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="password">{t("login.password")}</label>
          <input id="password" type="password" {...register("password", { required: true })} />
          {errors.password && <small className="error">{t("login.passwordError")}</small>}
        </div>
        <button className="btn" type="submit" disabled={isSubmitting} style={{ width: "100%", marginTop: 18 }}>
          {t(isSubmitting ? "login.submitting" : "login.submit")}
        </button>
        <p className="subtitle" style={{ marginTop: 16 }}>
          {t("login.noAccount")} <Link to="/register">{t("login.createAccount")}</Link>
        </p>
        <p className="auth-legal"><Link to="/privacy">{t("footer.privacy")}</Link></p>
      </form>
    </div>
  );
}
