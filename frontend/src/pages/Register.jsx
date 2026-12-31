import { useState } from "react";
import { Link, Navigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Choice, Field } from "../components/Field.jsx";
import FadeIn from "../components/FadeIn.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { register as registerRequest } from "../services/authService.js";
import { landingPath } from "../routes/access.js";
import { EMAIL } from "../utils/patterns.js";

export default function Register() {
  const { isAuthenticated, role } = useAuth();
  const { t, serverError } = useLanguage();
  const [problem, setProblem] = useState("");
  const [created, setCreated] = useState(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  if (isAuthenticated) {
    return <Navigate to={landingPath(null, role)} replace />;
  }

  async function onSubmit(values) {
    setProblem("");
    try {
      await registerRequest(values);
      setCreated(true);
    } catch (err) {
      setProblem(serverError(err, t("register.failed")));
    }
  }

  const [beforeLink, afterLink] = t("register.acceptPrivacy").split("{link}");

  return (
    <FadeIn as="section" className="auth auth-left">
      <img
        className="auth-photo"
        src="/club/gallery-1.webp"
        width="946"
        height="476"
        alt={t("photos.beams")}
      />
      <div className="auth-panel glass glass-box">
        <h1>{t("register.title")}</h1>
        <p>{t("register.intro")}</p>
        {created ? (
          <>
            <p className="form-message" role="status">{t("register.done")}</p>
            <Link className="button button-main" to="/login">{t("register.signIn")}</Link>
          </>
        ) : (
          <form className="form" noValidate onSubmit={handleSubmit(onSubmit)}>
            <Field
              id="name"
              label={t("register.name")}
              autoComplete="name"
              maxLength={80}
              error={errors.name && t("register.nameError")}
              {...register("name", { required: true, minLength: 2 })}
            />
            <Field
              id="email"
              label={t("register.email")}
              type="email"
              autoComplete="email"
              error={errors.email && t("register.emailError")}
              {...register("email", { required: true, pattern: EMAIL })}
            />
            <Field
              id="password"
              label={t("register.password")}
              type="password"
              autoComplete="new-password"
              help={t("register.passwordHelp")}
              error={errors.password && t("register.passwordError")}
              {...register("password", { required: true, minLength: 8 })}
            />
            <Choice
              id="privacy"
              error={errors.privacyAcknowledged && t("register.privacyError")}
              {...register("privacyAcknowledged", { required: true })}
            >
              {beforeLink}<Link to="/privacy" target="_blank">{t("register.privacyLink")}</Link>{afterLink}
            </Choice>
            <Choice id="marketing" {...register("marketingConsent")}>{t("register.marketing")}</Choice>
            {problem && <p className="form-message" role="alert">{problem}</p>}
            <button className="button button-main" type="submit" disabled={isSubmitting}>
              {t(isSubmitting ? "register.submitting" : "register.submit")}
            </button>
          </form>
        )}
        {!created && <p className="auth-other">{t("register.haveAccount")} <Link to="/login">{t("register.signIn")}</Link></p>}
      </div>
    </FadeIn>
  );
}
