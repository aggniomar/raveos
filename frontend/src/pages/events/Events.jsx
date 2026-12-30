import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import Figures from "../../components/office/Figures.jsx";
import Filters, { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Status from "../../components/office/Status.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { cancelEvent, createEvent, deleteEvent, listEvents, updateEvent } from "../../services/eventService.js";
import { clubNow, hasEnded } from "../../utils/clubTime.js";
import { eventPhotos } from "../../utils/photos.js";
import { useAction } from "../../utils/useAction.js";
import { useLoaded } from "../../utils/useLoaded.js";
import EventDetails from "./EventDetails.jsx";
import EventForm, { EVENT_STATUSES } from "./EventForm.jsx";

/** The nights that match the search, and all of them for the figures. */
function loadNights(q, status) {
  return Promise.all([listEvents({ q: q || undefined, status: status || undefined }), listEvents()]);
}

export default function Events() {
  const { t, label } = useLanguage();
  const { role } = useAuth();
  const toast = useToast();
  const canManage = role === "ADMIN" || role === "MANAGER";
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const { data, loading, error: loadError, load, reload } = useLoaded(loadNights);
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { run, busy, error, clear } = useAction();
  const [nights, all] = data || [[], []];

  function search(text = query, wanted = status) {
    clear();
    load(text.trim(), wanted);
  }

  useEffect(() => {
    setQuery(incoming);
    search(incoming);
  }, [incoming]);

  function edit(night) {
    clear();
    setEditing(night);
  }

  /** Used by the Cancel button and by the status in the form. */
  function confirmCancel(night) {
    return toast.confirm(t("officeEvents.cancelConfirm", { name: night.name }), {
      confirmLabel: t("officeEvents.cancelAction"),
      cancelLabel: t("office.keep"),
    });
  }

  async function save(night) {
    const isNew = editing === "new";
    const cancels = !isNew && night.status === "CANCELLED" && editing.status !== "CANCELLED";
    if (cancels && !(await confirmCancel(editing))) {
      return;
    }
    const saved = await run(
      () => (isNew ? createEvent(night) : updateEvent(editing.id, night)),
      t(isNew ? "officeEvents.added" : "officeEvents.saved"),
      t("officeEvents.saveError"),
    );
    if (saved) {
      setEditing(null);
      await reload();
    }
  }

  async function cancel(night) {
    if (await confirmCancel(night) && await run(() => cancelEvent(night.id), t("officeEvents.cancelled"), t("officeEvents.cancelError"))) {
      await reload();
    }
  }

  async function remove(night) {
    const sure = await toast.confirm(t("officeEvents.deleteConfirm", { name: night.name }), {
      confirmLabel: t("officeEvents.deleteAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => deleteEvent(night.id), t("officeEvents.deleted"), t("officeEvents.deleteError"))) {
      setEditing(null);
      await reload();
    }
  }

  const now = clubNow();
  const count = (match) => (data ? all.filter(match).length : "—");

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.events")}</h1>
        <div className="actions">
          <Link className="button" to="/calendar">{t("office.calendar")}</Link>
          {canManage && <button className="button button-main" type="button" onClick={() => edit("new")}>{t("officeEvents.new")}</button>}
        </div>
      </header>
      <Figures items={[
        { label: t("officeEvents.total"), value: count(() => true) },
        { label: t("officeEvents.upcoming"), value: count((night) => ["PLANNED", "CONFIRMED"].includes(night.status) && !hasEnded(night, now)) },
        { label: t("officeEvents.done"), value: count((night) => night.status === "COMPLETED") },
        { label: t("officeEvents.off"), value: count((night) => night.status === "CANCELLED") },
      ]} />
      <Filters query={query} onQuery={setQuery} onSearch={() => search()} placeholder={t("officeEvents.searchExample")}>
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={(wanted) => { setStatus(wanted); search(query, wanted); }}
          options={EVENT_STATUSES.map((value) => [value, label("eventStatus", value)])}
        />
      </Filters>
      {error && !editing && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={loading}
        error={loadError}
        onRetry={reload}
        empty={nights.length === 0 && t(all.length === 0 ? "officeEvents.none" : "officeEvents.noneFound")}
      >
        <ul className="night-rows">
          {nights.map((night) => (
            <NightRow key={night.id} night={night}>
              <button className="text-link" type="button" onClick={() => setSelected(night)}>{t("office.view")}</button>
              {canManage && (
                <>
                  <button className="text-link" type="button" onClick={() => edit(night)}>{t("office.edit")}</button>
                  {night.status !== "CANCELLED" && (
                    <button className="text-link" type="button" disabled={busy} onClick={() => cancel(night)}>{t("office.cancel")}</button>
                  )}
                  <button className="text-link" type="button" disabled={busy} onClick={() => remove(night)}>{t("office.delete")}</button>
                </>
              )}
            </NightRow>
          ))}
        </ul>
      </ListState>
      {selected && <EventDetails event={selected} onClose={() => setSelected(null)} />}
      {editing && (
        <EventForm
          event={editing}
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

/** The children are the actions. */
function NightRow({ night, children }) {
  const { t, formatDay } = useLanguage();
  const share = Math.min(1, night.enrolled / night.capacity) || 0;

  return (
    <li className="night-row glass">
      <img src={eventPhotos(night)[0]} alt="" loading="lazy" />
      <div className="night-row-text">
        <h2>{night.name}</h2>
        <p>{formatDay(night.date)}, {night.startTime?.slice(0, 5)}</p>
        <p>{night.location}</p>
      </div>
      <div className="night-row-seats">
        <Status of="eventStatus" value={night.status} />
        <p><strong>{night.enrolled} / {night.capacity}</strong> {t("officeEvents.seats")}</p>
        <div className="meter" aria-hidden="true"><span style={{ width: `${share * 100}%` }} /></div>
      </div>
      <div className="row-actions">{children}</div>
    </li>
  );
}
