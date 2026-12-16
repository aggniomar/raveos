import { useEffect, useMemo, useState } from "react";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { listEvents } from "../../services/eventService.js";
import { getErrorMessage } from "../../services/api.js";

const WEEKDAYS = ["Mon", "Tue", "Wed", "Thu", "Fri", "Sat", "Sun"];
const VISIBLE_STATUSES = new Set(["PLANNED", "CONFIRMED"]);

function startOfMonth(date) {
  return new Date(date.getFullYear(), date.getMonth(), 1);
}

function addMonths(date, amount) {
  return new Date(date.getFullYear(), date.getMonth() + amount, 1);
}

function monthCells(current) {
  const first = startOfMonth(current);
  const startOffset = (first.getDay() + 6) % 7;
  const daysInMonth = new Date(current.getFullYear(), current.getMonth() + 1, 0).getDate();
  const cells = [];
  for (let i = 0; i < startOffset; i += 1) {
    cells.push(null);
  }
  for (let day = 1; day <= daysInMonth; day += 1) {
    cells.push(new Date(current.getFullYear(), current.getMonth(), day));
  }
  while (cells.length % 7 !== 0) {
    cells.push(null);
  }
  return cells;
}

function sameDay(eventDate, cellDate) {
  return eventDate === [
    cellDate.getFullYear(),
    String(cellDate.getMonth() + 1).padStart(2, "0"),
    String(cellDate.getDate()).padStart(2, "0"),
  ].join("-");
}

export default function EventCalendar() {
  const toast = useToast();
  const [month, setMonth] = useState(() => startOfMonth(new Date()));
  const [events, setEvents] = useState([]);
  const [selected, setSelected] = useState(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    listEvents()
      .then((data) => setEvents(data.filter((event) => VISIBLE_STATUSES.has(event.status))))
      .catch((err) => toast.error(getErrorMessage(err, "Could not load calendar")))
      .finally(() => setLoading(false));
  }, []);

  const cells = useMemo(() => monthCells(month), [month]);
  const label = month.toLocaleDateString(undefined, { month: "long", year: "numeric" });
  const today = new Date();

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Event calendar</h1>
          <p className="subtitle">Month view of planned and confirmed events. Click an event for details.</p>
        </div>
        <div className="row-actions">
          <button className="btn secondary" type="button" onClick={() => setMonth(addMonths(month, -1))}>Previous</button>
          <button className="btn secondary" type="button" onClick={() => setMonth(startOfMonth(new Date()))}>Today</button>
          <button className="btn secondary" type="button" onClick={() => setMonth(addMonths(month, 1))}>Next</button>
        </div>
      </div>

      <div className="card calendar-toolbar">
        <strong>{label}</strong>
      </div>

      {loading ? <Loading /> : (
        <div className="card calendar">
          <div className="calendar-weekdays">
            {WEEKDAYS.map((day) => <div key={day}>{day}</div>)}
          </div>
          <div className="calendar-grid">
            {cells.map((cell, index) => {
              const dayEvents = cell
                ? events.filter((event) => event.date && sameDay(event.date, cell))
                : [];
              const isToday = cell
                && cell.getDate() === today.getDate()
                && cell.getMonth() === today.getMonth()
                && cell.getFullYear() === today.getFullYear();
              return (
                <div key={index} className={`calendar-cell ${cell ? "" : "empty-day"} ${isToday ? "today" : ""}`}>
                  {cell && <div className="calendar-day">{cell.getDate()}</div>}
                  {dayEvents.map((event) => (
                    <button
                      key={event.id}
                      type="button"
                      className={`calendar-event ${event.status.toLowerCase()}`}
                      onClick={() => setSelected(event)}
                    >
                      {event.startTime?.slice(0, 5)} {event.name}
                    </button>
                  ))}
                </div>
              );
            })}
          </div>
        </div>
      )}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <p>{selected.description || "No description"}</p>
          <p className="subtitle">
            {selected.location} · {selected.date} · {selected.startTime}–{selected.endTime}
          </p>
          <p>Expected {selected.expectedAttendance} · Actual {selected.actualAttendance} · Capacity {selected.capacity}</p>
          <StatusBadge value={selected.status} />
        </Modal>
      )}
    </div>
  );
}
