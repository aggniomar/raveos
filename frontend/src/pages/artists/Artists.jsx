import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Field } from "../../components/Field.jsx";
import PhotoField from "../../components/PhotoField.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import Figures from "../../components/office/Figures.jsx";
import Filters, { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Status from "../../components/office/Status.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { createArtist, deleteArtist, listArtists, updateArtist } from "../../services/artistService.js";
import { EMAIL } from "../../utils/patterns.js";
import { artistName, artistPhoto } from "../../utils/photos.js";
import { useAction } from "../../utils/useAction.js";
import { useLoaded } from "../../utils/useLoaded.js";

const STATUSES = ["AVAILABLE", "UNAVAILABLE"];
const NEW_ARTIST = {
  name: "", stageName: "", genre: "", email: "", phone: "", description: "", imageUrl: "", bookingPrice: "", status: "AVAILABLE",
};

/** The artists that match the search, and all of them for the figures. */
function loadArtists(q, status) {
  return Promise.all([listArtists({ q: q || undefined, status: status || undefined }), listArtists()]);
}

export default function Artists() {
  const { t, label, money } = useLanguage();
  const { role } = useAuth();
  const toast = useToast();
  const canManage = role === "ADMIN" || role === "MANAGER";
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const { data, loading, error: loadError, load, reload } = useLoaded(loadArtists);
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { run, busy, error, clear } = useAction();
  const [artists, all] = data || [[], []];

  function search(text = query, wanted = status) {
    clear();
    load(text.trim(), wanted);
  }

  useEffect(() => {
    setQuery(incoming);
    search(incoming);
  }, [incoming]);

  function edit(artist) {
    clear();
    setEditing(artist);
  }

  async function save(artist) {
    const isNew = editing === "new";
    const saved = await run(
      () => (isNew ? createArtist(artist) : updateArtist(editing.id, artist)),
      t(isNew ? "officeArtists.added" : "officeArtists.saved"),
      t("officeArtists.saveError"),
    );
    if (saved) {
      setEditing(null);
      await reload();
    }
  }

  async function remove(artist) {
    const sure = await toast.confirm(t("officeArtists.deleteConfirm", { name: artistName(artist) }), {
      confirmLabel: t("officeArtists.deleteAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => deleteArtist(artist.id), t("officeArtists.deleted"), t("officeArtists.deleteError"))) {
      setEditing(null);
      await reload();
    }
  }

  const count = (match) => (data ? all.filter(match).length : "—");

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.artists")}</h1>
        {canManage && <button className="button button-main" type="button" onClick={() => edit("new")}>{t("officeArtists.new")}</button>}
      </header>
      <Figures items={[
        { label: t("officeArtists.total"), value: count(() => true) },
        { label: t("officeArtists.available"), value: count((artist) => artist.status === "AVAILABLE") },
        { label: t("officeArtists.unavailable"), value: count((artist) => artist.status === "UNAVAILABLE") },
        { label: t("officeArtists.value"), value: money(data && all.reduce((sum, artist) => sum + (artist.bookingPrice || 0), 0)), help: t("officeArtists.valueHelp") },
      ]} />
      <Filters query={query} onQuery={setQuery} onSearch={() => search()} placeholder={t("officeArtists.searchExample")}>
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={(wanted) => { setStatus(wanted); search(query, wanted); }}
          options={STATUSES.map((value) => [value, label("artistStatus", value)])}
        />
      </Filters>
      {error && !editing && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={loading}
        error={loadError}
        onRetry={reload}
        empty={artists.length === 0 && t("officeArtists.none")}
      >
        <ul className="cards office-cards">
          {artists.map((artist) => (
            <li key={artist.id} className="photo-card photo-card-portrait glass">
              <img src={artistPhoto(artist)} alt="" loading="lazy" />
              <div className="photo-card-text">
                <h2>{artistName(artist)}</h2>
                <p>{artist.genre}</p>
                <p>{money(artist.bookingPrice)}</p>
                <p>{artist.userId ? t("officeArtists.linked") : t("officeArtists.unlinked")}</p>
                <Status of="artistStatus" value={artist.status} />
                <div className="row-actions">
                  <button className="text-link" type="button" onClick={() => setSelected(artist)}>{t("office.view")}</button>
                  {canManage && (
                    <>
                      <button className="text-link" type="button" onClick={() => edit(artist)}>{t("office.edit")}</button>
                      <button className="text-link" type="button" disabled={busy} onClick={() => remove(artist)}>{t("office.delete")}</button>
                    </>
                  )}
                </div>
              </div>
            </li>
          ))}
        </ul>
      </ListState>
      {selected && (
        <Dialog title={artistName(selected)} onClose={() => setSelected(null)}>
          <p className="dialog-lead">{selected.description || t("officeArtists.noDescription")}</p>
          <dl className="facts">
            <div><dt>{t("office.name")}</dt><dd>{selected.name}</dd></div>
            <div><dt>{t("officeArtists.genre")}</dt><dd>{selected.genre}</dd></div>
            <div><dt>{t("officeArtists.price")}</dt><dd>{money(selected.bookingPrice)}</dd></div>
            <div><dt>{t("office.email")}</dt><dd>{selected.email || "—"}</dd></div>
            <div><dt>{t("office.phone")}</dt><dd>{selected.phone || "—"}</dd></div>
            <div><dt>{t("office.status")}</dt><dd>{label("artistStatus", selected.status)}</dd></div>
          </dl>
        </Dialog>
      )}
      {editing && (
        <ArtistForm
          artist={editing}
          busy={busy}
          error={error}
          onSave={save}
          onDelete={() => remove(editing)}
          onClose={() => edit(null)}
        />
      )}
    </div>
  );
}

function ArtistForm({ artist, busy, error, onSave, onDelete, onClose }) {
  const { t, label } = useLanguage();
  const isNew = artist === "new";
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: isNew ? NEW_ARTIST : artist,
  });

  /** The server wants null for what is not known. */
  function send(values) {
    onSave({
      ...values,
      stageName: values.stageName || null,
      email: values.email || null,
      phone: values.phone || null,
      description: values.description || null,
      imageUrl: values.imageUrl || null,
      bookingPrice: Number(values.bookingPrice),
    });
  }

  return (
    <Dialog title={t(isNew ? "officeArtists.new" : "officeArtists.edit")} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit(send)}>
        <div className="form-row">
          <Field
            id="artist-name"
            label={t("office.name")}
            maxLength={80}
            error={errors.name && t("office.nameError")}
            {...register("name", { required: true, minLength: 2 })}
          />
          <Field
            id="artist-stage-name"
            label={t("officeArtists.stageName")}
            maxLength={80}
            {...register("stageName")}
          />
        </div>
        <div className="form-row">
          <Field
            id="artist-genre"
            label={t("officeArtists.genre")}
            maxLength={60}
            error={errors.genre && t("officeArtists.genreError")}
            {...register("genre", { required: true })}
          />
          <Field
            id="artist-status"
            as="select"
            label={t("office.status")}
            {...register("status")}
          >
            {STATUSES.map((value) => <option key={value} value={value}>{label("artistStatus", value)}</option>)}
          </Field>
        </div>
        <div className="form-row">
          <Field
            id="artist-email"
            type="email"
            label={t("office.email")}
            error={errors.email && t("office.emailError")}
            {...register("email", { pattern: EMAIL })}
          />
          <Field
            id="artist-phone"
            type="tel"
            label={t("office.phone")}
            maxLength={30}
            {...register("phone")}
          />
        </div>
        <Field
          id="artist-price"
          type="number"
          min="0"
          step="0.01"
          label={t("officeArtists.priceDh")}
          error={errors.bookingPrice && t("office.priceError")}
          {...register("bookingPrice", { required: true, min: 0 })}
        />
        <PhotoField
          label={t("officeArtists.photo")}
          value={watch("imageUrl")}
          onChange={(url) => setValue("imageUrl", url, { shouldDirty: true })}
        />
        <Field
          id="artist-description"
          as="textarea"
          label={t("office.description")}
          maxLength={800}
          {...register("description")}
        />
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={busy}>{t("officeArtists.save")}</button>
          {!isNew && (
            <button className="button" type="button" disabled={busy} onClick={onDelete}>{t("officeArtists.deleteAction")}</button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
