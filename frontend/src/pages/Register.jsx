import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { register as registerRequest } from "../services/authService.js";
import { landingPath } from "../routes/access.js";
import BrandLogo from "../components/BrandLogo.jsx";
import LanguageSwitch from "../components/LanguageSwitch.jsx";

export default function Register() {
  const { isAuthenticated, role } = useAuth();
  const { t, serverError } = useLanguage();
  const toast = useToast();
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  if (isAuthenticated) {
    return <Navigate to={landingPath(null, role)} replace />;
  }

  async function onSubmit(values) {
    try {
      await registerRequest(values);
      toast.success(t("register.done"));
      reset();
    } catch (err) {
      toast.error(serverError(err, t("register.failed")));
    }
  }

  const [beforeLink, afterLink] = t("register.acceptPrivacy").split("{link}");

  return (
    <div className="auth-layout">
      <form className="auth-card" onSubmit={handleSubmit(onSubmit)}>
        <LanguageSwitch />
        <BrandLogo variant="auth" showWordmark />
        <h1>{t("register.title")}</h1>
        <p className="subtitle">{t("register.intro")}</p>
        <div className="field">
          <label htmlFor="name">{t("register.name")}</label>
          <input id="name" {...register("name", { required: true, minLength: 2 })} />
          {errors.name && <small className="error">{t("register.nameError")}</small>}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="email">{t("register.email")}</label>
          <input id="email" type="email" {...register("email", { required: true })} />
          {errors.email && <small className="error">{t("register.emailError")}</small>}
        </div>
        <div className="field" style={{ marginTop: 12 }}>
          <label htmlFor="password">{t("register.password")}</label>
          <input id="password" type="password" {...register("password", { required: true, minLength: 8 })} />
          {errors.password && <small className="error">{t("register.passwordError")}</small>}
        </div>
        <label className="consent-row">
          <input
            type="checkbox"
            {...register("privacyAcknowledged", { required: true })}
          />
          <span>{beforeLink}<Link to="/privacy" target="_blank">{t("register.privacyLink")}</Link>{afterLink}</span>
        </label>
        {errors.privacyAcknowledged && <small className="error">{t("register.privacyError")}</small>}
        <label className="consent-row optional">
          <input type="checkbox" {...register("marketingConsent")} />
          <span>{t("register.marketing")}</span>
        </label>
        <button className="btn" type="submit" disabled={isSubmitting} style={{ width: "100%", marginTop: 18 }}>
          {t(isSubmitting ? "register.submitting" : "register.submit")}
        </button>
        <p className="subtitle" style={{ marginTop: 16 }}>
          {t("register.haveAccount")} <Link to="/login">{t("register.signIn")}</Link>
        </p>
        <p className="auth-legal"><Link to="/privacy">{t("footer.privacy")}</Link></p>
      </form>
    </div>
  );
}
