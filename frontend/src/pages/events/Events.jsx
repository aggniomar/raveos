import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { cancelEvent, createEvent, deleteEvent, listEvents, updateEvent } from "../../services/eventService.js";
import { listEquipment } from "../../services/equipmentService.js";
import { getErrorMessage } from "../../services/api.js";
import ImageUpload from "../../components/ImageUpload.jsx";
import { availableOn } from "../../utils/equipmentAvailability.js";
import { clubNow, endsNextDay, eventSlot, hasEnded } from "../../utils/clubTime.js";
import { typedPrice } from "../../utils/money.js";
import PageStats, { countBy } from "../../components/PageStats.jsx";

const emptyEvent = {
  name: "",
  description: "",
  location: "",
  date: "",
  startTime: "20:00",
  endTime: "23:00",
  status: "PLANNED",
  capacity: 200,
  expectedAttendance: 0,
  actualAttendance: 0,
  theme: "",
  artistName: "",
  rules: "",
  imageUrls: "",
  earlyBirdPrice: "",
  standardPrice: "",
  vipPrice: "",
  equipment: [],
};

const CATEGORY_ORDER = [
  "Mixers",
  "DJ Equipment",
  "Speakers",
  "Microphones",
  "Cables",
  "Lighting",
];

const CATEGORY_LABELS = {
  Mixers: "Mixing desks",
  "DJ Equipment": "DJ equipment",
  Speakers: "Speakers",
  Microphones: "Mics",
  Cables: "Cables",
  Lighting: "Lighting",
};

function categoryLabel(category) {
  const key = category || "Other";
  return CATEGORY_LABELS[key] || key;
}

function eventStats(inventory) {
  const now = clubNow();
  const upcoming = countBy(inventory, (event) =>
    (event.status === "PLANNED" || event.status === "CONFIRMED") && !hasEnded(event, now)
  );
  return [
    { label: "Total events", value: inventory.length, icon: "events", tone: "slate", hint: "All nights in the calendar" },
    { label: "Upcoming", value: upcoming, icon: "calendar", tone: "green", hint: "Planned or confirmed, not over yet" },
    { label: "Completed", value: countBy(inventory, (event) => event.status === "COMPLETED"), icon: "events", tone: "blue", hint: "Past nights already closed" },
    { label: "Cancelled", value: countBy(inventory, (event) => event.status === "CANCELLED"), icon: "events", tone: "orange", hint: "Nights that were called off" },
  ];
}

function groupEquipment(items) {
  const groups = new Map();
  items.forEach((item) => {
    const key = item.category || "Other";
    if (!groups.has(key)) {
      groups.set(key, []);
    }
    groups.get(key).push(item);
  });
  return [...groups.entries()].sort(([a], [b]) => {
    const ia = CATEGORY_ORDER.indexOf(a);
    const ib = CATEGORY_ORDER.indexOf(b);
    return (ia === -1 ? 99 : ia) - (ib === -1 ? 99 : ib) || a.localeCompare(b);
  });
}

export default function Events() {
  const { role } = useAuth();
  const toast = useToast();
  const canManage = role === "ADMIN" || role === "MANAGER";
  const [searchParams] = useSearchParams();
  const [events, setEvents] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const [catalog, setCatalog] = useState([]);
  const { register, handleSubmit, reset, setValue, watch } = useForm({ defaultValues: emptyEvent });
  const [eventDate, startTime, endTime] = watch(["date", "startTime", "endTime"]);
  const selectedGear = watch("equipment") || [];
  const excludeEventId = editing && editing !== "new" ? editing.id : null;

  async function refresh(nextQuery) {
    const text = typeof nextQuery === "string" ? nextQuery : query;
    setLoading(true);
    try {
      const [filtered, all] = await Promise.all([
        listEvents({ q: text || undefined, status: status || undefined }),
        listEvents(),
      ]);
      setEvents(filtered);
      setInventory(all);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load events"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const incoming = searchParams.get("q") || "";
    setQuery(incoming);
    refresh(incoming);
  }, [searchParams]);

  async function loadCatalog() {
    try {
      setCatalog(await listEquipment());
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load equipment"));
    }
  }

  function openCreate() {
    setEditing("new");
    reset(emptyEvent);
    loadCatalog();
  }

  function openEdit(event) {
    setEditing(event);
    reset({
      ...event,
      startTime: event.startTime?.slice(0, 5),
      endTime: event.endTime?.slice(0, 5),
      imageUrls: (event.imageUrls || []).join("\n"),
      equipment: event.equipment || [],
    });
    loadCatalog();
  }

  function selectedQty(equipmentId) {
    const match = selectedGear.find((item) => item.equipmentId === equipmentId);
    return match ? Number(match.quantity || 0) : 0;
  }

  function setGearQuantity(equipmentId, quantity) {
    const next = selectedGear.filter((item) => item.equipmentId !== equipmentId);
    if (quantity > 0) {
      next.push({ equipmentId, quantity });
    }
    setValue("equipment", next, { shouldDirty: true });
  }

  /** Used by the Cancel button and by the status in the form. */
  function confirmCancel(event) {
    return toast.confirm(`Cancel ${event.name}? Its tickets and reservations will be cancelled too.`, {
      danger: true,
      confirmLabel: "Cancel the event",
      cancelLabel: "Keep it",
    });
  }

  async function onSubmit(values) {
    if (editing !== "new" && values.status === "CANCELLED" && editing.status !== "CANCELLED"
      && !(await confirmCancel(editing))) {
      return;
    }
    const payload = {
      ...values,
      capacity: Number(values.capacity),
      expectedAttendance: Number(values.expectedAttendance || 0),
      actualAttendance: Number(values.actualAttendance || 0),
      earlyBirdPrice: typedPrice(values.earlyBirdPrice),
      standardPrice: typedPrice(values.standardPrice),
      vipPrice: typedPrice(values.vipPrice),
      imageUrls: String(values.imageUrls || "")
        .split(/\n|,/)
        .map((url) => url.trim())
        .filter(Boolean),
      equipment: (values.equipment || [])
        .filter((item) => item?.equipmentId && Number(item.quantity) > 0)
        .map((item) => ({ equipmentId: item.equipmentId, quantity: Number(item.quantity) })),
    };
    try {
      if (editing === "new") {
        await createEvent(payload);
        toast.success("Event added successfully.");
      } else {
        await updateEvent(editing.id, payload);
        toast.success("Event updated successfully.");
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save event"));
    }
  }

  async function onCancel(event) {
    if (!(await confirmCancel(event))) {
      return;
    }
    try {
      await cancelEvent(event.id);
      toast.success("Event cancelled successfully.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not cancel event"));
    }
  }

  async function onDelete(event) {
    const confirmed = await toast.confirm(`Delete "${event.name}" permanently?`, { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await deleteEvent(event.id);
      toast.success("Event deleted successfully.");
      setEditing(null);
      setSelected(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete event"));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Events</h1>
          <p className="subtitle">Plan, confirm, and track live nights.</p>
        </div>
        <div className="row-actions">
          <Link className="btn secondary" to="/calendar">Calendar</Link>
          {canManage && <button className="btn" type="button" onClick={openCreate}>New event</button>}
        </div>
      </div>
      <PageStats cards={eventStats(inventory)} />
      <div className="toolbar">
        <input placeholder="Search events" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="PLANNED">PLANNED</option>
          <option value="CONFIRMED">CONFIRMED</option>
          <option value="COMPLETED">COMPLETED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <button className="btn secondary" type="button" onClick={() => refresh()}>Filter</button>
      </div>
      {loading ? <Loading /> : events.length === 0 ? (
        <div className="empty">No events found.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Date</th>
                <th>Location</th>
                <th>Status</th>
                <th>Seats taken</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {events.map((event) => (
                <tr key={event.id}>
                  <td>{event.name}</td>
                  <td>{event.date} {event.startTime?.slice(0, 5)}</td>
                  <td>{event.location}</td>
                  <td><StatusBadge value={event.status} /></td>
                  <td>{event.enrolled}/{event.capacity}</td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => setSelected(event)}>View</button>
                    {canManage && <button className="btn secondary" type="button" onClick={() => openEdit(event)}>Edit</button>}
                    {canManage && event.status !== "CANCELLED" && (
                      <button className="btn ghost" type="button" onClick={() => onCancel(event)}>Cancel</button>
                    )}
                    {canManage && (
                      <button className="btn danger" type="button" onClick={() => onDelete(event)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <p>{selected.description || "No description"}</p>
          <p className="subtitle">{selected.location} · {selected.date} · {selected.startTime}–{selected.endTime}</p>
          <p>{selected.theme ? `Theme: ${selected.theme}` : ""} {selected.artistName ? `· Artist: ${selected.artistName}` : ""}</p>
          <p>Expected {selected.expectedAttendance} · Seats taken {selected.enrolled} · Attendance {selected.actualAttendance} · Capacity {selected.capacity}</p>
          <StatusBadge value={selected.status} />
          {selected.equipment?.length > 0 && (
            <div className="event-equipment-list">
              <p className="subtitle">Equipment</p>
              <ul>
                {selected.equipment.map((item) => (
                  <li key={item.equipmentId}>{item.quantity} × {item.name}</li>
                ))}
              </ul>
            </div>
          )}
        </Modal>
      )}

      {editing && (
        <Modal title={editing === "new" ? "Create event" : "Edit event"} onClose={() => setEditing(null)}>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field full"><label>Name</label><input {...register("name", { required: true })} /></div>
            <div className="field full"><label>Description</label><textarea {...register("description")} /></div>
            <div className="field"><label>Location</label><input {...register("location", { required: true })} /></div>
            <div className="field"><label>Date</label><input type="date" {...register("date", { required: true })} /></div>
            <div className="field"><label>Start</label><input type="time" {...register("startTime", { required: true })} /></div>
            <div className="field">
              <label>End</label>
              <input type="time" {...register("endTime", { required: true })} />
              {endsNextDay({ startTime, endTime }) && <small className="field-help">Ends the next day.</small>}
            </div>
            <div className="field">
              <label>Status</label>
              <select {...register("status")}>
                <option value="PLANNED">PLANNED</option>
                <option value="CONFIRMED">CONFIRMED</option>
                <option value="COMPLETED">COMPLETED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <div className="field"><label>Capacity</label><input type="number" min="1" {...register("capacity", { required: true })} /></div>
            <div className="field"><label>Expected attendance</label><input type="number" min="0" {...register("expectedAttendance")} /></div>
            <div className="field"><label>Actual attendance</label><input type="number" min="0" {...register("actualAttendance")} /></div>
            <div className="field"><label>Theme</label><input {...register("theme")} /></div>
            <div className="field"><label>Artist of the night</label><input {...register("artistName")} /></div>
            <div className="field"><label>Early bird (DH)</label><input type="number" min="0" step="0.01" {...register("earlyBirdPrice")} /></div>
            <div className="field"><label>Standard (DH)</label><input type="number" min="0" step="0.01" {...register("standardPrice")} /></div>
            <div className="field"><label>VIP (DH)</label><input type="number" min="0" step="0.01" {...register("vipPrice")} /></div>
            <small className="field-help full">Leave a price empty if that ticket is not on sale. 0 means free.</small>
            <div className="field full"><label>Rules</label><textarea {...register("rules")} /></div>
            <div className="field full">
              <label>Equipment needed</label>
              {!eventDate ? (
                <small className="field-help">Pick an event date to see what is free.</small>
              ) : catalog.length === 0 ? (
                <small className="field-help">No equipment in inventory yet.</small>
              ) : (
                <div className="equipment-picker">
                  {groupEquipment(catalog).map(([category, items]) => (
                    <section key={category} className="equipment-category">
                      <h3>{categoryLabel(category)}</h3>
                      {items.map((item) => {
                        const available = availableOn(item, eventSlot({ date: eventDate, startTime, endTime }), excludeEventId);
                        const quantity = selectedQty(item.id);
                        const selected = quantity > 0;
                        const blocked = item.status === "MAINTENANCE" || (available <= 0 && !selected);
                        return (
                          <label key={item.id} className={`equipment-pick${blocked ? " is-blocked" : ""}`}>
                            <input
                              type="checkbox"
                              checked={selected}
                              disabled={blocked}
                              onChange={(event) => setGearQuantity(item.id, event.target.checked ? 1 : 0)}
                            />
                            <span className="equipment-pick-copy">
                              <strong>{item.name}</strong>
                              <small>
                                {item.status === "MAINTENANCE"
                                  ? "In maintenance"
                                  : `${available} available on this date`}
                              </small>
                            </span>
                            {selected && (
                              <input
                                type="number"
                                min="1"
                                max={available}
                                value={quantity}
                                onChange={(event) => setGearQuantity(item.id, Number(event.target.value || 0))}
                              />
                            )}
                          </label>
                        );
                      })}
                    </section>
                  ))}
                </div>
              )}
            </div>
            <div className="field full">
              <label>Gallery images</label>
              <input type="hidden" {...register("imageUrls")} />
              <ImageUpload
                multiple
                value={watch("imageUrls")}
                onChange={(urls) => setValue("imageUrls", urls, { shouldDirty: true })}
              />
            </div>
            <div className="full row-actions">
              <button className="btn" type="submit">Save event</button>
              {editing !== "new" && (
                <button className="btn danger" type="button" onClick={() => onDelete(editing)}>Delete event</button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
