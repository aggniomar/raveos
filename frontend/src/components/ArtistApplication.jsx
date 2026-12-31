import { useCallback, useEffect, useRef, useState } from "react";
import { useForm } from "react-hook-form";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { listMyArtistApplications, submitArtistApplication } from "../services/artistApplicationService.js";
import { me } from "../services/authService.js";
import FadeIn from "./FadeIn.jsx";
import { Choice, Field } from "./Field.jsx";

const RULES = [
  "artistProfile.rule1",
  "artistProfile.rule2",
  "artistProfile.rule3",
  "artistProfile.rule4",
  "artistProfile.rule5",
];

/** A customer applies to become an artist, then follows the answer here. The page knows when the form is open. */
export default function ArtistApplication({ writing, onWriting }) {
  const { token, updateSession } = useAuth();
  const { t, serverError } = useLanguage();
  const toast = useToast();
  const [state, setState] = useState("loading");
  const [latest, setLatest] = useState(null);

  const load = useCallback(() => listMyArtistApplications()
    .then((applications) => {
      setLatest(applications.find((item) => item.status === "PENDING") || applications[0] || null);
      setState("ready");
    })
    .catch(() => setState("error")), []);

  useEffect(() => {
    load();
  }, [load]);

  function retry() {
    setState("loading");
    load();
  }

  // The answer of the team changes the role of the account.
  async function checkAgain() {
    try {
      const current = await me();
      updateSession({ token, user: current });
      toast.success(t(current.role === "ARTIST" ? "artistProfile.nowArtist" : "artistProfile.refreshed"));
      await load();
    } catch (err) {
      toast.error(serverError(err, t("artistProfile.refreshError")));
    }
  }

  async function sent() {
    onWriting(false);
    toast.success(t("artistProfile.sent"));
    await load();
  }

  return (
    <FadeIn as="section" className="account-panel application glass glass-box">
      <h2>{t("account.artistTitle")}</h2>
      {state === "loading" && <p role="status">{t("common.loading")}</p>}
      {state === "error" && (
        <>
          <p role="alert">{t("artistProfile.refreshError")}</p>
          <button className="button" type="button" onClick={retry}>{t("common.tryAgain")}</button>
        </>
      )}
      {state === "ready" && latest?.status === "PENDING" && (
        <>
          <p>{t("artistProfile.review")}</p>
          <p><strong>{latest.stageName}</strong> · {latest.genre}</p>
          <button className="button" type="button" onClick={checkAgain}>{t("artistProfile.refresh")}</button>
        </>
      )}
      {state === "ready" && latest?.status !== "PENDING" && !writing && (
        <>
          <p>{t(latest?.status === "DECLINED" ? "artistProfile.declined" : "account.artistText")}</p>
          {latest?.status === "DECLINED" && latest.managerMessage && <p>{latest.managerMessage}</p>}
          <button className="button" type="button" onClick={() => onWriting(true)}>{t("account.artistAction")}</button>
        </>
      )}
      {state === "ready" && latest?.status !== "PENDING" && writing && (
        <ApplicationForm onSent={sent} onCancel={() => onWriting(false)} />
      )}
    </FadeIn>
  );
}

function ApplicationForm({ onSent, onCancel }) {
  const { t, serverError } = useLanguage();
  const heading = useRef(null);
  const [error, setError] = useState("");
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm();

  // The button that opened this form is gone, so the keyboard continues from here.
  useEffect(() => heading.current.focus(), []);

  async function send(values) {
    setError("");
    try {
      await submitArtistApplication({ ...values, bookingPrice: Number(values.bookingPrice) });
      await onSent();
    } catch (err) {
      setError(serverError(err, t("artistProfile.sendError")));
    }
  }

  return (
    <>
      <h3 ref={heading} tabIndex={-1}>{t("artistProfile.rulesTitle")}</h3>
      <ol className="rules">{RULES.map((rule) => <li key={rule}>{t(rule)}</li>)}</ol>
      <form className="form" noValidate onSubmit={handleSubmit(send)}>
        <div className="form-row">
          <Field
            id="application-name"
            label={t("artistProfile.stageName")}
            maxLength={80}
            error={errors.stageName && t("artistProfile.stageNameError")}
            {...register("stageName", { validate: (value) => value.trim().length >= 2 })}
          />
          <Field
            id="application-genre"
            label={t("artistProfile.genre")}
            placeholder={t("artistProfile.genreExample")}
            maxLength={60}
            error={errors.genre && t("artistProfile.genreError")}
            {...register("genre", { validate: (value) => value.trim() !== "" })}
          />
        </div>
        <div className="form-row">
          <Field
            id="application-phone"
            label={t("artistProfile.phone")}
            type="tel"
            autoComplete="tel"
            maxLength={30}
            {...register("phone")}
          />
          <Field
            id="application-price"
            label={t("artistProfile.price")}
            type="number"
            min="0"
            step="0.01"
            error={errors.bookingPrice && t("artistProfile.priceError")}
            {...register("bookingPrice", { required: true, min: 0 })}
          />
        </div>
        <Field
          id="application-description"
          as="textarea"
          label={t("artistProfile.description")}
          placeholder={t("artistProfile.descriptionExample")}
          maxLength={800}
          error={errors.description && t("artistProfile.descriptionError")}
          {...register("description", { validate: (value) => value.trim().length >= 20 })}
        />
        <Choice
          id="application-rules"
          error={errors.acceptedRules && t("artistProfile.rulesError")}
          {...register("acceptedRules", { required: true })}
        >
          {t("artistProfile.acceptRules")}
        </Choice>
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={isSubmitting}>
            {t(isSubmitting ? "artistProfile.sending" : "artistProfile.send")}
          </button>
          <button className="button" type="button" disabled={isSubmitting} onClick={onCancel}>{t("common.cancel")}</button>
        </div>
      </form>
    </>
  );
}
