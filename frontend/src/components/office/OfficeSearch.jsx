import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { listArtists } from "../../services/artistService.js";
import { listBookings } from "../../services/bookingService.js";
import { listEquipment } from "../../services/equipmentService.js";
import { listEvents } from "../../services/eventService.js";
import { listTickets } from "../../services/ticketService.js";
import { ticketTypeName } from "../../utils/ticketTypes.js";
import Dialog from "./Dialog.jsx";

const MOST = 5;

/** Search in the whole back office: nights, artists, bookings, tickets and equipment. */
export default function OfficeSearch({ onClose }) {
  const { t, label, formatDay } = useLanguage();
  const [query, setQuery] = useState("");
  const [state, setState] = useState("idle");
  const [found, setFound] = useState([]);
  const needle = query.trim().toLowerCase();

  useEffect(() => {
    if (needle.length < 2) {
      setState("idle");
      return undefined;
    }
    let old = false;
    setState("loading");
    const timer = window.setTimeout(() => {
      Promise.all([
        listEvents({ q: needle }),
        listArtists({ q: needle }),
        listBookings(),
        listTickets({ q: needle, size: MOST }),
        listEquipment({ q: needle }),
      ])
        .then((answers) => {
          if (!old) {
            setFound(answers);
            setState("ready");
          }
        })
        .catch(() => !old && setState("error"));
    }, 250);
    return () => {
      old = true;
      window.clearTimeout(timer);
    };
  }, [needle]);

  const results = state === "ready" ? toResults(found) : [];

  function toResults([events, artists, bookings, tickets, equipment]) {
    const matches = (booking) => [booking.event?.name, booking.artist?.name, booking.artist?.stageName, booking.notes]
      .some((value) => String(value || "").toLowerCase().includes(needle));
    const line = (kind, page, id, title, detail, q = title) => ({ kind, id, title, detail, to: `${page}?q=${encodeURIComponent(q)}` });
    return [
      ...events.slice(0, MOST).map((event) => line("office.events", "/events", event.id, event.name, `${formatDay(event.date)}, ${event.location}`)),
      ...artists.slice(0, MOST).map((artist) => line("office.artists", "/artists", artist.id, artist.stageName || artist.name, artist.genre)),
      ...bookings.filter(matches).slice(0, MOST).map((booking) => line(
        "office.bookings", "/bookings", booking.id, booking.event?.name || t("office.bookings"),
        booking.artist?.stageName || booking.artist?.name || label("bookingStatus", booking.status), booking.event?.name || "",
      )),
      ...tickets.items.map((ticket) => line(
        "office.tickets", "/tickets", ticket.id, ticket.customerName,
        [ticketTypeName(ticket.ticketType, t), ticket.reference || ticket.customerEmail].filter(Boolean).join(", "),
      )),
      ...equipment.slice(0, MOST).map((item) => line("office.equipment", "/equipment", item.id, item.name, item.category)),
    ];
  }

  return (
    <Dialog title={t("office.search")} onClose={onClose}>
      <div className="form-field">
        <input
          type="search"
          autoFocus
          aria-label={t("office.searchEverything")}
          placeholder={t("office.searchEverything")}
          value={query}
          onChange={(event) => setQuery(event.target.value)}
        />
      </div>
      <div role="status">
        {state === "loading" && <p className="search-note">{t("office.searching")}</p>}
        {state === "error" && <p className="search-note">{t("office.searchError")}</p>}
        {state === "ready" && results.length === 0 && <p className="search-note">{t("office.searchEmpty")}</p>}
      </div>
      {results.length > 0 && (
        <ul className="search-results">
          {results.map((item) => (
            <li key={item.kind + item.id}>
              <Link to={item.to} onClick={onClose}>
                <span>
                  <strong>{item.title}</strong>
                  <small>{item.detail}</small>
                </span>
                <small>{t(item.kind)}</small>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </Dialog>
  );
}
