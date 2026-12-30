import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import ArtistBookingRequestsPanel from "../../components/ArtistBookingRequestsPanel.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { cancelBooking, createBooking, deleteBooking, listBookings, updateBooking } from "../../services/bookingService.js";
import { listEvents } from "../../services/eventService.js";
import { listArtists } from "../../services/artistService.js";
import { getErrorMessage } from "../../services/api.js";
import PageStats, { countBy, sumBy } from "../../components/PageStats.jsx";
import { money } from "../../utils/money.js";

const emptyBooking = {
  eventId: "",
  artistId: "",
  bookingDate: "",
  status: "PENDING",
  amount: 0,
  notes: "",
};

export default function Bookings() {
  const { role } = useAuth();
  const toast = useToast();
  const isArtist = role === "ARTIST";
  const [searchParams] = useSearchParams();
  const [bookings, setBookings] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [events, setEvents] = useState([]);
  const [artists, setArtists] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [loading, setLoading] = useState(!isArtist);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { register, handleSubmit, reset, setValue, watch } = useForm({ defaultValues: emptyBooking });
  const selectedEventId = watch("eventId");
  const selectedArtistId = watch("artistId");
  const formEvent = events.find((event) => event.id === selectedEventId);
  const formArtist = artists.find((artist) => artist.id === selectedArtistId);

  function applyEventDetails(id) {
    const event = events.find((item) => item.id === id);
    setValue("bookingDate", event?.date || "", { shouldDirty: true, shouldValidate: true });
  }

  function applyArtistPrice(id) {
    const artist = artists.find((item) => item.id === id);
    setValue("amount", Number(artist?.bookingPrice || 0), { shouldDirty: true, shouldValidate: true });
  }

  async function refresh(nextQuery) {
    if (isArtist) {
      return;
    }
    const text = typeof nextQuery === "string" ? nextQuery : query;
    setLoading(true);
    try {
      const [bookingData, allBookings, eventData, artistData] = await Promise.all([
        listBookings({ status: status || undefined, eventId: eventId || undefined }),
        listBookings(),
        listEvents(),
        listArtists(),
      ]);
      const needle = text.trim().toLowerCase();
      const filtered = needle
        ? bookingData.filter((booking) => [
          booking.event?.name,
          booking.artist?.name,
          booking.artist?.stageName,
          booking.notes,
          booking.status,
        ].some((value) => String(value || "").toLowerCase().includes(needle)))
        : bookingData;
      setBookings(filtered);
      setInventory(allBookings);
      setEvents(eventData);
      setArtists(artistData);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load bookings"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    if (isArtist) {
      return;
    }
    const incoming = searchParams.get("q") || "";
    setQuery(incoming);
    refresh(incoming);
  }, [searchParams, isArtist]);

  async function onSubmit(values) {
    const payload = {
      ...values,
      artistId: values.artistId || null,
      amount: Number(values.amount),
    };
    try {
      if (editing === "new") {
        await createBooking(payload);
        toast.success("Booking added successfully.");
      } else {
        await updateBooking(editing.id, payload);
        toast.success("Booking updated successfully.");
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save booking"));
    }
  }

  async function onCancel(booking) {
    const confirmed = await toast.confirm("Cancel this booking?");
    if (!confirmed) {
      return;
    }
    try {
      await cancelBooking(booking.id);
      toast.success("Booking cancelled successfully.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not cancel booking"));
    }
  }

  async function onDelete(booking) {
    const confirmed = await toast.confirm("Delete this booking permanently?", { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await deleteBooking(booking.id);
      toast.success("Booking deleted successfully.");
      setEditing(null);
      setSelected(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete booking"));
    }
  }

  if (isArtist) {
    return (
      <div>
        <div className="page-header">
          <div>
            <h1 className="page-title">My booking requests</h1>
            <p className="subtitle">
              Manage customer requests for your services, and keep your live offer up to date.
            </p>
          </div>
          <Link className="btn secondary" to="/book-artist#my-services">Edit my services</Link>
        </div>
        <ArtistBookingRequestsPanel mode="artist" />
      </div>
    );
  }

  return (
    <div>
      <ArtistBookingRequestsPanel mode="staff" />
      <div className="page-header">
        <div>
          <h1 className="page-title">Bookings</h1>
          <p className="subtitle">Connect events, artists, and commercial status.</p>
        </div>
        <button className="btn" type="button" onClick={() => { setEditing("new"); reset(emptyBooking); }}>New booking</button>
      </div>
      <PageStats cards={[
        { label: "Total bookings", value: inventory.length, icon: "bookings", tone: "slate", hint: "All artist reservations" },
        { label: "Pending", value: countBy(inventory, (booking) => booking.status === "PENDING"), icon: "bookings", tone: "orange", hint: "Waiting for confirmation" },
        { label: "Confirmed", value: countBy(inventory, (booking) => booking.status === "CONFIRMED"), icon: "bookings", tone: "green", hint: "Signed and scheduled" },
        {
          label: "Confirmed value",
          value: money(sumBy(inventory, (booking) => (
            booking.status === "CONFIRMED" || booking.status === "COMPLETED" ? booking.amount : 0
          ))),
          icon: "revenue",
          tone: "blue",
          hint: "Confirmed and completed fees",
        },
      ]} />
      <div className="toolbar">
        <input placeholder="Search event or artist" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="PENDING">PENDING</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="CANCELLED">CANCELLED</option>
          <option value="COMPLETED">COMPLETED</option>
        </select>
        <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">All events</option>
          {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
        </select>
        <button className="btn secondary" type="button" onClick={() => refresh()}>Filter</button>
      </div>
      {loading ? <Loading /> : bookings.length === 0 ? (
        <div className="empty">No bookings yet.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Artist</th>
                <th>Date</th>
                <th>Amount</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {bookings.map((booking) => (
                <tr key={booking.id}>
                  <td>{booking.event?.name || booking.eventId}</td>
                  <td>{booking.artist?.stageName || booking.artist?.name || "—"}</td>
                  <td>{booking.bookingDate}</td>
                  <td>{money(booking.amount)}</td>
                  <td><StatusBadge value={booking.status} /></td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => setSelected(booking)}>View</button>
                    <button className="btn secondary" type="button" onClick={() => { setEditing(booking); reset({ ...booking, artistId: booking.artistId || "" }); }}>Edit</button>
                    {booking.status !== "CANCELLED" && (
                      <button className="btn ghost" type="button" onClick={() => onCancel(booking)}>Cancel</button>
                    )}
                    <button className="btn danger" type="button" onClick={() => onDelete(booking)}>Delete</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && (
        <Modal title="Booking details" onClose={() => setSelected(null)}>
          <p>{selected.event?.name || selected.eventId}</p>
          <p className="subtitle">{selected.notes || "No notes"}</p>
          <StatusBadge value={selected.status} />
        </Modal>
      )}
      {editing && (
        <Modal title={editing === "new" ? "Create booking" : "Edit booking"} onClose={() => setEditing(null)}>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field">
              <label>Event</label>
              <select {...register("eventId", {
                required: true,
                onChange: (event) => applyEventDetails(event.target.value),
              })}>
                <option value="">Select event</option>
                {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Artist</label>
              <select {...register("artistId", {
                onChange: (event) => applyArtistPrice(event.target.value),
              })}>
                <option value="">No artist</option>
                {artists.map((artist) => <option key={artist.id} value={artist.id}>{artist.stageName || artist.name}</option>)}
              </select>
            </div>
            <div className="field">
              <label>Date <span className="field-source">from event</span></label>
              <input type="date" {...register("bookingDate", { required: true })} />
            </div>
            <div className="field">
              <label>Schedule <span className="field-source">from event</span></label>
              <input
                type="text"
                value={formEvent ? `${formEvent.startTime || "—"} – ${formEvent.endTime || "—"}` : ""}
                placeholder="Select an event"
                readOnly
              />
            </div>
            <div className="field">
              <label>Amount <span className="field-source">from artist price</span></label>
              <input type="number" min="0" step="0.01" {...register("amount", { required: true })} />
              {formArtist && <small className="field-help">Default rate for {formArtist.stageName || formArtist.name}</small>}
            </div>
            <div className="field">
              <label>Location <span className="field-source">from event</span></label>
              <input type="text" value={formEvent?.location || ""} placeholder="Select an event" readOnly />
            </div>
            <div className="field">
              <label>Status</label>
              <select {...register("status")}>
                <option value="PENDING">PENDING</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="CANCELLED">CANCELLED</option>
                <option value="COMPLETED">COMPLETED</option>
              </select>
            </div>
            <div className="field full"><label>Notes</label><textarea {...register("notes")} /></div>
            <div className="full row-actions">
              <button className="btn" type="submit">Save booking</button>
              {editing !== "new" && (
                <button className="btn danger" type="button" onClick={() => onDelete(editing)}>Delete booking</button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
