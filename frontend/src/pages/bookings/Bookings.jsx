import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Dialog from "../../components/office/Dialog.jsx";
import Figures from "../../components/office/Figures.jsx";
import Filters, { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Status from "../../components/office/Status.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { listArtistBookingRequests } from "../../services/artistBookingRequestService.js";
import { listArtists } from "../../services/artistService.js";
import { cancelBooking, createBooking, deleteBooking, listBookings, updateBooking } from "../../services/bookingService.js";
import { listEvents } from "../../services/eventService.js";
import { artistName } from "../../utils/photos.js";
import { useAction } from "../../utils/useAction.js";
import { useLoaded } from "../../utils/useLoaded.js";
import ArtistRequests from "./ArtistRequests.jsx";
import BookingForm, { BOOKING_STATUSES } from "./BookingForm.jsx";
import MyArtistRequests from "./MyArtistRequests.jsx";

/** The server filters by status and night. The words are searched here, in the names and the notes. */
async function loadAll(q, status, eventId) {
  const [found, all, events, artists] = await Promise.all([
    listBookings({ status: status || undefined, eventId: eventId || undefined }),
    listBookings(),
    listEvents(),
    listArtists(),
  ]);
  const words = q.toLowerCase();
  const bookings = found.filter((booking) => (
    [booking.event?.name, booking.artist?.name, booking.artist?.stageName, booking.notes]
      .some((text) => (text || "").toLowerCase().includes(words))
  ));
  return { bookings, all, events, artists };
}

/** An artist and the team have the same address, but not the same page. */
export default function Bookings() {
  const { role } = useAuth();
  return role === "ARTIST" ? <MyArtistRequests /> : <OfficeBookings />;
}

function OfficeBookings() {
  const { t, label, money, formatDay } = useLanguage();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const { data, loading, error: loadError, load, reload } = useLoaded(loadAll);
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { run, busy, error, clear } = useAction();
  const { bookings, all, events, artists } = data || { bookings: [], all: [], events: [], artists: [] };

  function search(changes = {}) {
    const wanted = { query, status, eventId, ...changes };
    clear();
    load(wanted.query.trim(), wanted.status, wanted.eventId);
  }

  useEffect(() => {
    setQuery(incoming);
    search({ query: incoming });
  }, [incoming]);

  function edit(booking) {
    clear();
    setEditing(booking);
  }

  async function save(booking) {
    const isNew = editing === "new";
    const saved = await run(
      () => (isNew ? createBooking(booking) : updateBooking(editing.id, booking)),
      t(isNew ? "officeBookings.added" : "officeBookings.saved"),
      t("officeBookings.saveError"),
    );
    if (saved) {
      setEditing(null);
      await reload();
    }
  }

  async function cancel(booking) {
    const sure = await toast.confirm(t("officeBookings.cancelConfirm", { night: nightOf(booking) }), {
      confirmLabel: t("officeBookings.cancelAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => cancelBooking(booking.id), t("officeBookings.cancelled"), t("officeBookings.cancelError"))) {
      await reload();
    }
  }

  async function remove(booking) {
    const sure = await toast.confirm(t("officeBookings.deleteConfirm", { night: nightOf(booking) }), {
      confirmLabel: t("officeBookings.deleteAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => deleteBooking(booking.id), t("officeBookings.deleted"), t("officeBookings.deleteError"))) {
      setEditing(null);
      await reload();
    }
  }

  const count = (wanted) => (data ? all.filter((booking) => booking.status === wanted).length : "—");
  const agreed = all.filter((booking) => ["CONFIRMED", "COMPLETED"].includes(booking.status))
    .reduce((total, booking) => total + Number(booking.amount || 0), 0);

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.bookings")}</h1>
        <button className="button button-main" type="button" onClick={() => edit("new")}>{t("officeBookings.new")}</button>
      </header>
      <section>
        <h2>{t("officeRequests.title")}</h2>
        <ArtistRequests readPage={listArtistBookingRequests} />
      </section>
      <h2>{t("officeBookings.title")}</h2>
      <Figures items={[
        { label: t("officeBookings.total"), value: data ? all.length : "—" },
        { label: t("officeBookings.pending"), value: count("PENDING") },
        { label: t("officeBookings.confirmed"), value: count("CONFIRMED") },
        { label: t("officeBookings.agreed"), value: money(data && agreed), help: t("officeBookings.agreedHelp") },
      ]} />
      <Filters query={query} onQuery={setQuery} onSearch={() => search()} placeholder={t("officeBookings.searchExample")}>
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={(value) => { setStatus(value); search({ status: value }); }}
          options={BOOKING_STATUSES.map((value) => [value, label("bookingStatus", value)])}
        />
        <FilterSelect
          label={t("office.night")}
          all={t("office.allNights")}
          value={eventId}
          onChange={(value) => { setEventId(value); search({ eventId: value }); }}
          options={events.map((event) => [event.id, event.name])}
        />
      </Filters>
      {error && !editing && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={loading}
        error={loadError}
        onRetry={reload}
        empty={bookings.length === 0 && t(all.length === 0 ? "officeBookings.none" : "officeBookings.noneFound")}
      >
        <table className="rows">
          <thead>
            <tr>
              <th>{t("office.night")}</th>
              <th>{t("office.artist")}</th>
              <th>{t("office.date")}</th>
              <th>{t("officeBookings.amount")}</th>
              <th>{t("office.status")}</th>
              <th><span className="for-readers">{t("office.actions")}</span></th>
            </tr>
          </thead>
          <tbody>
            {bookings.map((booking) => (
              <tr key={booking.id}>
                <td className="row-title"><strong>{nightOf(booking)}</strong></td>
                <td className="row-long" data-label={t("office.artist")}>{artistName(booking.artist) || "—"}</td>
                <td className="one-line" data-label={t("office.date")}>{formatDay(booking.bookingDate)}</td>
                <td className="one-line" data-label={t("officeBookings.amount")}>{money(booking.amount)}</td>
                <td data-label={t("office.status")}><Status of="bookingStatus" value={booking.status} /></td>
                <td className="row-actions">
                  <button className="text-link" type="button" onClick={() => setSelected(booking)}>{t("office.view")}</button>
                  <button className="text-link" type="button" onClick={() => edit(booking)}>{t("office.edit")}</button>
                  {booking.status !== "CANCELLED" && (
                    <button className="text-link" type="button" disabled={busy} onClick={() => cancel(booking)}>{t("office.cancel")}</button>
                  )}
                  <button className="text-link" type="button" disabled={busy} onClick={() => remove(booking)}>{t("office.delete")}</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </ListState>
      {selected && (
        <Dialog title={nightOf(selected)} onClose={() => setSelected(null)}>
          <p className="dialog-lead">{selected.notes || t("officeBookings.noNotes")}</p>
          <dl className="facts">
            <div><dt>{t("office.artist")}</dt><dd>{artistName(selected.artist) || "—"}</dd></div>
            <div><dt>{t("office.date")}</dt><dd>{formatDay(selected.bookingDate)}</dd></div>
            <div><dt>{t("officeBookings.amount")}</dt><dd>{money(selected.amount)}</dd></div>
            <div><dt>{t("office.status")}</dt><dd>{label("bookingStatus", selected.status)}</dd></div>
          </dl>
        </Dialog>
      )}
      {editing && (
        <BookingForm
          booking={editing}
          events={events}
          artists={artists}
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

const nightOf = (booking) => booking.event?.name || booking.eventId;
