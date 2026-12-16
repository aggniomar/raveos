import { useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { Icon } from "./icons.jsx";
import { listEvents } from "../services/eventService.js";
import { listArtists } from "../services/artistService.js";
import { listBookings } from "../services/bookingService.js";
import { listTickets } from "../services/ticketService.js";
import { listEquipment } from "../services/equipmentService.js";

function includes(value, query) {
  return String(value || "").toLowerCase().includes(query);
}

export default function GlobalSearch() {
  const navigate = useNavigate();
  const boxRef = useRef(null);
  const inputRef = useRef(null);
  const [query, setQuery] = useState("");
  const [open, setOpen] = useState(false);
  const [loading, setLoading] = useState(false);
  const [results, setResults] = useState([]);

  useEffect(() => {
    function onHotkey(event) {
      if ((event.ctrlKey || event.metaKey) && event.key.toLowerCase() === "k") {
        event.preventDefault();
        inputRef.current?.focus();
        setOpen(true);
      }
      if (event.key === "Escape") {
        setOpen(false);
      }
    }
    function onClick(event) {
      if (boxRef.current && !boxRef.current.contains(event.target)) {
        setOpen(false);
      }
    }
    window.addEventListener("keydown", onHotkey);
    window.addEventListener("mousedown", onClick);
    return () => {
      window.removeEventListener("keydown", onHotkey);
      window.removeEventListener("mousedown", onClick);
    };
  }, []);

  useEffect(() => {
    const needle = query.trim().toLowerCase();
    if (needle.length < 2) {
      setResults([]);
      setLoading(false);
      return undefined;
    }

    let cancelled = false;
    setLoading(true);
    const timer = window.setTimeout(async () => {
      try {
        const [events, artists, bookings, tickets, equipment] = await Promise.all([
          listEvents({ q: needle }),
          listArtists({ q: needle }),
          listBookings(),
          listTickets(),
          listEquipment({ q: needle }),
        ]);
        if (cancelled) {
          return;
        }
        const matched = [
          ...events.slice(0, 5).map((event) => ({
            id: event.id,
            type: "Event",
            title: event.name,
            detail: `${event.location} · ${event.date}`,
            to: `/events?q=${encodeURIComponent(event.name)}`,
          })),
          ...artists.slice(0, 5).map((artist) => ({
            id: artist.id,
            type: "Artist",
            title: artist.stageName || artist.name,
            detail: artist.genre,
            to: `/artists?q=${encodeURIComponent(artist.stageName || artist.name)}`,
          })),
          ...bookings
            .filter((booking) => [
              booking.event?.name,
              booking.artist?.name,
              booking.artist?.stageName,
              booking.notes,
            ].some((value) => includes(value, needle)))
            .slice(0, 5)
            .map((booking) => ({
              id: booking.id,
              type: "Booking",
              title: booking.event?.name || "Booking",
              detail: booking.artist?.stageName || booking.artist?.name || booking.status,
              to: `/bookings?q=${encodeURIComponent(booking.event?.name || "")}`,
            })),
          ...tickets
            .filter((ticket) => [ticket.customerName, ticket.customerEmail, ticket.ticketType]
              .some((value) => includes(value, needle)))
            .slice(0, 5)
            .map((ticket) => ({
              id: ticket.id,
              type: "Ticket",
              title: ticket.customerName,
              detail: `${ticket.ticketType} · ${ticket.customerEmail}`,
              to: `/tickets?q=${encodeURIComponent(ticket.customerName)}`,
            })),
          ...equipment.slice(0, 5).map((item) => ({
            id: item.id,
            type: "Equipment",
            title: item.name,
            detail: item.category,
            to: `/equipment?q=${encodeURIComponent(item.name)}`,
          })),
        ];
        setResults(matched);
      } catch {
        if (!cancelled) {
          setResults([]);
        }
      } finally {
        if (!cancelled) {
          setLoading(false);
        }
      }
    }, 250);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
  }, [query]);

  function go(to) {
    setOpen(false);
    setQuery("");
    setResults([]);
    navigate(to);
  }

  function onSubmit(event) {
    event.preventDefault();
    if (results[0]) {
      go(results[0].to);
      return;
    }
    const needle = query.trim();
    if (needle) {
      go(`/events?q=${encodeURIComponent(needle)}`);
    }
  }

  const hint = navigator.platform.toLowerCase().includes("mac") ? "⌘K" : "Ctrl K";

  return (
    <div className="search-wrap" ref={boxRef}>
      <form className="search-box" onSubmit={onSubmit}>
        <Icon name="search" />
        <input
          ref={inputRef}
          value={query}
          onChange={(e) => {
            setQuery(e.target.value);
            setOpen(true);
          }}
          onFocus={() => setOpen(true)}
          placeholder="Search events, artists, bookings..."
        />
        <span className="search-hint">{hint}</span>
      </form>
      {open && query.trim().length >= 2 && (
        <div className="search-results">
          {loading && <div className="search-empty">Searching…</div>}
          {!loading && results.length === 0 && (
            <div className="search-empty">No matches for “{query.trim()}”</div>
          )}
          {!loading && results.map((item) => (
            <button key={`${item.type}-${item.id}`} className="search-item" type="button" onClick={() => go(item.to)}>
              <span className="search-type">{item.type}</span>
              <span>
                <strong>{item.title}</strong>
                <small>{item.detail}</small>
              </span>
            </button>
          ))}
        </div>
      )}
    </div>
  );
}
