import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useForm } from "react-hook-form";
import ArtistApplication from "../components/ArtistApplication.jsx";
import ChangePasswordForm from "../components/ChangePasswordForm.jsx";
import FadeIn from "../components/FadeIn.jsx";
import { Choice, Field } from "../components/Field.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  cancelAccountDeletion,
  exportMyData,
  requestAccountDeletion,
  updateMyProfile,
} from "../services/userService.js";

export default function PrivacyAccount() {
  const { role } = useAuth();
  const { t } = useLanguage();
  const [applying, setApplying] = useState(false);

  return (
    <div className="page">
      <header className="page-head">
        <h1>{t("account.title")}</h1>
        <p className="lead">{t("account.intro")}</p>
      </header>
      <div className="account-grid">
        <div className="account-column">
          <ProfilePanel quiet={role === "USER" && applying} />
          {role === "USER" && <ArtistApplication writing={applying} onWriting={setApplying} />}
          {role === "ARTIST" && (
            <FadeIn as="section" className="account-panel glass glass-box">
              <h2>{t("artistProfile.title")}</h2>
              <p>{t("artistProfile.accepted")}</p>
              <Link className="button" to="/book-artist">{t("artistProfile.open")}</Link>
            </FadeIn>
          )}
        </div>
        <div className="account-column">
          <ChangePasswordForm />
          <ExportPanel />
          <DeletionPanel />
        </div>
      </div>
    </div>
  );
}

/** quiet leaves the white button to the artist application. */
function ProfilePanel({ quiet }) {
  const { user, updateSession } = useAuth();
  const { t, serverError } = useLanguage();
  const toast = useToast();
  const [error, setError] = useState("");
  const { register, handleSubmit, reset, formState: { errors, isSubmitting } } = useForm();

  useEffect(() => {
    reset({ name: user?.name || "", marketingConsent: Boolean(user?.marketingConsent) });
  }, [user, reset]);

  async function save(values) {
    setError("");
    try {
      updateSession(await updateMyProfile(values));
      toast.success(t("accountMessages.profileSaved"));
    } catch (err) {
      setError(serverError(err, t("accountMessages.profileError")));
    }
  }

  return (
    <FadeIn as="section" className="account-panel glass glass-box">
      <h2>{t("account.profileTitle")}</h2>
      <form className="form" noValidate onSubmit={handleSubmit(save)}>
        <Field
          id="account-name"
          label={t("register.name")}
          autoComplete="name"
          maxLength={80}
          error={errors.name && t("register.nameError")}
          {...register("name", { required: true, minLength: 2 })}
        />
        <Field
          id="account-email"
          label={t("register.email")}
          type="email"
          help={t("account.emailHelp")}
          value={user?.email || ""}
          readOnly
        />
        <Choice id="account-news" {...register("marketingConsent")}>{t("account.marketing")}</Choice>
        {error && <p className="form-message" role="alert">{error}</p>}
        <button className={quiet ? "button" : "button button-main"} type="submit" disabled={isSubmitting}>
          {t(isSubmitting ? "artistProfile.saving" : "account.save")}
        </button>
      </form>
    </FadeIn>
  );
}

function ExportPanel() {
  const { t, serverError } = useLanguage();
  const toast = useToast();
  const [exporting, setExporting] = useState(false);
  const [error, setError] = useState("");

  async function download() {
    setExporting(true);
    setError("");
    try {
      const data = await exportMyData();
      const url = URL.createObjectURL(new Blob([JSON.stringify(data, null, 2)], { type: "application/json" }));
      const anchor = document.createElement("a");
      anchor.href = url;
      anchor.download = `raveos-personal-data-${new Date().toISOString().slice(0, 10)}.json`;
      anchor.click();
      URL.revokeObjectURL(url);
      toast.success(t("accountMessages.exported"));
    } catch (err) {
      setError(serverError(err, t("accountMessages.exportError")));
    } finally {
      setExporting(false);
    }
  }

  return (
    <FadeIn as="section" className="account-panel glass glass-box">
      <h2>{t("account.exportTitle")}</h2>
      <p>{t("account.exportText")}</p>
      {error && <p className="form-message" role="alert">{error}</p>}
      <button className="button" type="button" disabled={exporting} onClick={download}>
        {t(exporting ? "accountMessages.exporting" : "account.exportAction")}
      </button>
    </FadeIn>
  );
}

function DeletionPanel() {
  const { user, token, updateSession } = useAuth();
  const { t, serverError, formatMoment } = useLanguage();
  const toast = useToast();
  const [error, setError] = useState("");
  const asked = user?.deletionRequestedAt;
  const action = t(asked ? "account.deleteCancel" : "account.deleteAction");

  async function change() {
    const confirmed = await toast.confirm(
      t(asked ? "accountMessages.deleteCancelConfirm" : "accountMessages.deleteConfirm"),
      { confirmLabel: action, cancelLabel: t("common.close"), danger: !asked }
    );
    if (!confirmed) {
      return;
    }
    setError("");
    try {
      updateSession({ token, user: await (asked ? cancelAccountDeletion : requestAccountDeletion)() });
      toast.success(t(asked ? "accountMessages.deleteCancelled" : "accountMessages.deletionSent"));
    } catch (err) {
      setError(serverError(err, t("accountMessages.deletionError")));
    }
  }

  return (
    <FadeIn as="section" className="account-panel glass glass-box">
      <h2>{t("account.deleteTitle")}</h2>
      <p>{t("account.deleteText")}</p>
      {asked && <p className="form-message">{t("accountMessages.deleteRequested", { date: formatMoment(asked) })}</p>}
      {error && <p className="form-message" role="alert">{error}</p>}
      <button className="button" type="button" onClick={change}>{action}</button>
    </FadeIn>
  );
}
