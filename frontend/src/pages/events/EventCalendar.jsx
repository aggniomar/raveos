import { useEffect, useMemo, useState } from "react";
import ListState from "../../components/office/ListState.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { listEvents } from "../../services/eventService.js";
import { clubToday } from "../../utils/clubTime.js";
import { useLoaded } from "../../utils/useLoaded.js";
import EventDetails from "./EventDetails.jsx";

const isOn = (night) => night.status === "PLANNED" || night.status === "CONFIRMED";
const loadNights = async () => (await listEvents()).filter(isOn);

// A month is its first day, in universal time: no clock change can move it.
const firstDay = (date) => new Date(`${date.slice(0, 7)}-01T00:00:00Z`);
const isoDay = (date) => date.toISOString().slice(0, 10);

function addMonths(month, amount) {
  return new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + amount, 1));
}

/** The days of the month as "2027-03-12", in weeks from Monday to Sunday. The days outside the month are null. */
function weeksOf(month) {
  const before = (month.getUTCDay() + 6) % 7;
  const length = new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth() + 1, 0)).getUTCDate();
  return Array.from({ length: Math.ceil((before + length) / 7) }, (_, week) => (
    Array.from({ length: 7 }, (_, weekday) => {
      const day = week * 7 + weekday - before + 1;
      return day >= 1 && day <= length ? isoDay(new Date(Date.UTC(month.getUTCFullYear(), month.getUTCMonth(), day))) : null;
    })
  ));
}

export default function EventCalendar() {
  const { t, language } = useLanguage();
  const [month, setMonth] = useState(() => firstDay(clubToday()));
  const [selected, setSelected] = useState(null);
  const { data, loading, error, load } = useLoaded(loadNights);
  const weeks = useMemo(() => weeksOf(month), [month]);

  useEffect(() => {
    load();
  }, []);

  const format = (options) => new Intl.DateTimeFormat(language, { ...options, timeZone: "UTC" });
  const title = format({ month: "long", year: "numeric" }).format(month);
  // 1 January 2024 is a Monday.
  const weekdays = Array.from({ length: 7 }, (_, index) => new Date(Date.UTC(2024, 0, index + 1)));
  const nightsOf = (day) => (data || []).filter((night) => night.date === day)
    .sort((a, b) => a.startTime.localeCompare(b.startTime));
  const isEmpty = weeks.flat().every((day) => !day || nightsOf(day).length === 0);

  return (
    <div className="office-page">
      <header className="office-head">
        <h1 aria-live="polite">{title[0].toUpperCase() + title.slice(1)}</h1>
        <div className="actions">
          <button className="button" type="button" onClick={() => setMonth(addMonths(month, -1))}>{t("office.previous")}</button>
          <button className="button" type="button" onClick={() => setMonth(firstDay(clubToday()))}>{t("officeEvents.today")}</button>
          <button className="button" type="button" onClick={() => setMonth(addMonths(month, 1))}>{t("office.next")}</button>
        </div>
      </header>
      <ListState loading={loading} error={error} onRetry={load}>
        {isEmpty && <p className="notice">{t("officeEvents.noneInMonth")}</p>}
        <table className="calendar">
          <thead>
            <tr>
              {weekdays.map((day) => (
                <th key={day.getTime()} scope="col" abbr={format({ weekday: "long" }).format(day)}>{format({ weekday: "short" }).format(day)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {weeks.map((week, index) => (
              <tr key={index}>
                {week.map((day, weekday) => {
                  const nights = day ? nightsOf(day) : [];
                  return (
                    <td key={weekday} className={nights.length > 0 ? "has-nights" : undefined} aria-current={day === clubToday() ? "date" : undefined}>
                      {day && (
                        <time dateTime={day}>
                          <span className="calendar-weekday">{format({ weekday: "long" }).format(new Date(day))}</span>
                          {Number(day.slice(8))}
                        </time>
                      )}
                      {nights.map((night) => (
                        <button
                          key={night.id}
                          type="button"
                          className={night.status === "CONFIRMED" ? "calendar-night calendar-night-sure" : "calendar-night"}
                          onClick={() => setSelected(night)}
                        >
                          {night.startTime.slice(0, 5)} {night.name}
                        </button>
                      ))}
                    </td>
                  );
                })}
              </tr>
            ))}
          </tbody>
        </table>
        <p className="calendar-key">{t("officeEvents.calendarKey")}</p>
      </ListState>
      {selected && <EventDetails event={selected} onClose={() => setSelected(null)} />}
    </div>
  );
}
