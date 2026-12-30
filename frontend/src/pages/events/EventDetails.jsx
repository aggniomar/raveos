import Dialog from "../../components/office/Dialog.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { endsNextDay } from "../../utils/clubTime.js";

/** Everything about one night, to read only. Used by the list and by the calendar. */
export default function EventDetails({ event, onClose }) {
  const { t, label, formatDay } = useLanguage();
  const facts = [
    ["office.status", label("eventStatus", event.status)],
    ["office.date", formatDay(event.date)],
    ["officeEvents.hours", `${event.startTime?.slice(0, 5)} – ${event.endTime?.slice(0, 5)}`],
    ["office.place", event.location],
    ["officeEvents.theme", event.theme],
    ["officeEvents.artistName", event.artistName],
    ["officeEvents.capacity", event.capacity],
    ["officeEvents.seatsTaken", event.enrolled],
    ["officeEvents.expected", event.expectedAttendance],
    ["officeEvents.present", event.actualAttendance],
  ].filter(([, value]) => value !== null && value !== undefined && value !== "");

  return (
    <Dialog title={event.name} onClose={onClose}>
      {event.description && <p className="dialog-lead">{event.description}</p>}
      <dl className="facts">
        {facts.map(([name, value]) => <div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}
        {event.equipment?.length > 0 && (
          <div>
            <dt>{t("office.equipment")}</dt>
            <dd>
              <ul>{event.equipment.map((item) => <li key={item.equipmentId}>{item.quantity} x {item.name}</li>)}</ul>
            </dd>
          </div>
        )}
      </dl>
      {endsNextDay(event) && <p className="form-help">{t("officeEvents.endsNextDay")}</p>}
    </Dialog>
  );
}
