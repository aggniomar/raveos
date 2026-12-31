import { useCallback, useEffect, useState } from "react";
import { useForm, useWatch } from "react-hook-form";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  createMyArtistProfile,
  deleteMyArtistProfile,
  getMyArtistProfile,
  updateMyArtistProfile,
} from "../services/artistApplicationService.js";
import { Field } from "./Field.jsx";
import PhotoField from "./PhotoField.jsx";

const EMPTY = {
  stageName: "", genre: "", phone: "", description: "", imageUrl: "", bookingPrice: "", status: "AVAILABLE",
};

function valuesOf(profile) {
  return Object.fromEntries(Object.entries(EMPTY).map(([name, empty]) => [name, profile?.[name] ?? empty]));
}

/** An artist publishes, changes or deletes the profile that visitors see. onProfile receives it each time, or null. quiet leaves the white button to another form. */
export default function ArtistProfileForm({ onProfile, quiet = false }) {
  const { t, serverError } = useLanguage();
  const toast = useToast();
  const [state, setState] = useState("loading");
  const [profile, setProfile] = useState(null);
  const [deleting, setDeleting] = useState(false);
  const [error, setError] = useState("");
  const { register, handleSubmit, reset, setValue, control, formState: { errors, isSubmitting } } = useForm({
    defaultValues: EMPTY,
  });
  const photo = useWatch({ control, name: "imageUrl" });

  const show = useCallback((found) => {
    setProfile(found);
    reset(valuesOf(found));
    setState("ready");
    onProfile(found);
  }, [onProfile, reset]);

  const load = useCallback(() => {
    setState("loading");
    getMyArtistProfile()
      .then(show)
      // Not found: nothing is published yet.
      .catch((err) => (err.response?.status === 404 ? show(null) : setState("error")));
  }, [show]);

  useEffect(load, [load]);

  async function save(values) {
    setError("");
    try {
      const payload = { ...values, bookingPrice: Number(values.bookingPrice) };
      const saved = await (profile ? updateMyArtistProfile : createMyArtistProfile)(payload);
      show(saved);
      toast.success(t(saved.status === "AVAILABLE" ? "artistProfile.saved" : "artistProfile.savedHidden"));
    } catch (err) {
      setError(serverError(err, t("artistProfile.saveError")));
    }
  }

  async function remove() {
    const confirmed = await toast.confirm(t("artistProfile.deleteConfirm"), {
      confirmLabel: t("artistProfile.delete"),
      cancelLabel: t("common.cancel"),
      danger: true,
    });
    if (!confirmed) {
      return;
    }
    setError("");
    setDeleting(true);
    try {
      await deleteMyArtistProfile();
      show(null);
      toast.success(t("artistProfile.deleted"));
    } catch (err) {
      setError(serverError(err, t("artistProfile.deleteError")));
    } finally {
      setDeleting(false);
    }
  }

  if (state === "loading") {
    return <div className="nights-state glass glass-box" role="status"><p>{t("common.loading")}</p></div>;
  }
  if (state === "error") {
    return (
      <div className="nights-state glass glass-box" role="alert">
        <p>{t("artistProfile.loadError")}</p>
        <button type="button" className="button" onClick={load}>{t("common.tryAgain")}</button>
      </div>
    );
  }
  const busy = isSubmitting || deleting;
  return (
    <form className="form glass glass-box" onSubmit={handleSubmit(save)} noValidate>
      <div className="form-row">
        <Field
          id="profile-name"
          label={t("artistProfile.stageName")}
          maxLength={80}
          error={errors.stageName && t("artistProfile.stageNameError")}
          {...register("stageName", { validate: (value) => value.trim() !== "" })}
        />
        <Field
          id="profile-genre"
          label={t("artistProfile.genre")}
          placeholder={t("artistProfile.genreExample")}
          maxLength={60}
          error={errors.genre && t("artistProfile.genreError")}
          {...register("genre", { validate: (value) => value.trim() !== "" })}
        />
        <Field
          id="profile-price"
          label={t("artistProfile.price")}
          type="number"
          min="0"
          step="0.01"
          error={errors.bookingPrice && t("artistProfile.priceError")}
          {...register("bookingPrice", { required: true, min: 0 })}
        />
        <Field
          id="profile-phone"
          label={t("artistProfile.phone")}
          type="tel"
          autoComplete="tel"
          maxLength={30}
          {...register("phone")}
        />
      </div>
      <Field
        id="profile-status"
        as="select"
        label={t("artistProfile.availability")}
        help={t("artistProfile.availabilityHelp")}
        {...register("status")}
      >
        <option value="AVAILABLE">{t("artistProfile.available")}</option>
        <option value="UNAVAILABLE">{t("artistProfile.unavailable")}</option>
      </Field>
      <PhotoField label={t("artistProfile.photo")} value={photo} onChange={(url) => setValue("imageUrl", url)} />
      <Field
        id="profile-description"
        as="textarea"
        label={t("artistProfile.description")}
        placeholder={t("artistProfile.descriptionExample")}
        maxLength={800}
        {...register("description")}
      />
      {error && <p className="form-message" role="alert">{error}</p>}
      <div className="actions">
        <button className={quiet ? "button" : "button button-main"} type="submit" disabled={busy}>
          {t(isSubmitting ? "artistProfile.saving" : profile ? "artistProfile.update" : "artistProfile.publish")}
        </button>
        {profile && (
          <button className="button" type="button" disabled={busy} onClick={remove}>{t("artistProfile.delete")}</button>
        )}
      </div>
    </form>
  );
}
