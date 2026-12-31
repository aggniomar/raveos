import { useState } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { changeMyPassword } from "../services/userService.js";
import FadeIn from "./FadeIn.jsx";
import { Field } from "./Field.jsx";

export default function ChangePasswordForm() {
  const { updateSession } = useAuth();
  const { t, serverError } = useLanguage();
  const toast = useToast();
  const [error, setError] = useState("");
  const { register, handleSubmit, reset, getValues, formState: { errors, isSubmitting } } = useForm();

  async function save({ currentPassword, newPassword }) {
    setError("");
    try {
      updateSession(await changeMyPassword({ currentPassword, newPassword }));
      reset();
      toast.success(t("accountMessages.passwordChanged"));
    } catch (err) {
      setError(serverError(err, t("accountMessages.passwordError")));
    }
  }

  return (
    <FadeIn as="section" className="account-panel glass glass-box">
      <h2>{t("account.passwordTitle")}</h2>
      <p>{t("account.passwordIntro")}</p>
      <form className="form" noValidate onSubmit={handleSubmit(save)}>
        <Field
          id="current-password"
          label={t("account.currentPassword")}
          type="password"
          autoComplete="current-password"
          error={errors.currentPassword && t("accountMessages.currentPasswordError")}
          {...register("currentPassword", { required: true })}
        />
        <Field
          id="new-password"
          label={t("account.newPassword")}
          type="password"
          autoComplete="new-password"
          error={errors.newPassword && t("accountMessages.passwordLength")}
          {...register("newPassword", { required: true, minLength: 8, maxLength: 72 })}
        />
        <Field
          id="repeat-password"
          label={t("account.repeatPassword")}
          type="password"
          autoComplete="new-password"
          error={errors.repeatPassword && t("accountMessages.passwordDifferent")}
          {...register("repeatPassword", { validate: (value) => value === getValues("newPassword") })}
        />
        {error && <p className="form-message" role="alert">{error}</p>}
        <button className="button" type="submit" disabled={isSubmitting}>
          {t(isSubmitting ? "artistProfile.saving" : "account.changePassword")}
        </button>
      </form>
    </FadeIn>
  );
}
