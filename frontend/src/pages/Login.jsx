import { useState } from "react";
import { Link, Navigate, useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Field } from "../components/Field.jsx";
import FadeIn from "../components/FadeIn.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { landingPath } from "../routes/access.js";
import { EMAIL } from "../utils/patterns.js";

export default function Login() {
  const { login, isAuthenticated, role } = useAuth();
  const { t, serverError } = useLanguage();
  const navigate = useNavigate();
  const location = useLocation();
  const [problem, setProblem] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  if (isAuthenticated) {
    return <Navigate to={landingPath(location.state?.from, role)} replace />;
  }

  async function onSubmit(values) {
    setProblem("");
    try {
      const user = await login(values);
      navigate(landingPath(location.state?.from, user?.role), { replace: true });
    } catch (err) {
      setProblem(serverError(err, t("common.genericError")));
    }
  }

  return (
    <FadeIn as="section" className="auth auth-soft">
      <img
        className="auth-photo"
        src="/club/about-photo-3.webp"
        width="1600"
        height="1181"
        alt={t("photos.crowdWide")}
      />
      <div className="auth-panel glass glass-box">
        <h1>{t("login.title")}</h1>
        <p>{t("login.intro")}</p>
        <form className="form" noValidate onSubmit={handleSubmit(onSubmit)}>
          <Field
            id="email"
            label={t("login.email")}
            type="email"
            autoComplete="email"
            error={errors.email && t("login.emailError")}
            {...register("email", { required: true, pattern: EMAIL })}
          />
          <Field
            id="password"
            label={t("login.password")}
            type="password"
            autoComplete="current-password"
            error={errors.password && t("login.passwordError")}
            {...register("password", { required: true })}
          />
          {problem && <p className="form-message" role="alert">{problem}</p>}
          <button className="button button-main" type="submit" disabled={isSubmitting}>
            {t(isSubmitting ? "login.submitting" : "login.submit")}
          </button>
        </form>
        <p className="auth-other">{t("login.noAccount")} <Link to="/register">{t("login.createAccount")}</Link></p>
      </div>
    </FadeIn>
  );
}
