import { useEffect, useMemo, useState } from "react";
import { Link } from "react-router-dom";
import Loading from "./Loading.jsx";
import Modal from "./Modal.jsx";
import StatusBadge from "./StatusBadge.jsx";
import EventExperienceCarousel from "./EventExperienceCarousel.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import { getPublicEvent, listPublicEvents } from "../services/artistBookingRequestService.js";
import { getErrorMessage } from "../services/api.js";

const FALLBACK_EVENT_IMAGE =
  "https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80";

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(`${value}T12:00:00`))
    : "Date to be announced";
}

const seatTypes = [
  { id: "EARLY_BIRD", label: "Early bird", hint: "Best value before the room fills" },
  { id: "STANDARD", label: "Standard", hint: "General admission to the floor" },
  { id: "VIP", label: "VIP", hint: "Priority entry and a reserved area" },
];

function seatPrice(event, type) {
  if (type === "EARLY_BIRD") {
    return Number(event.earlyBirdPrice || 0);
  }
  if (type === "VIP") {
    return Number(event.vipPrice || 0);
  }
  return Number(event.standardPrice || 0);
}

function eventImages(event) {
  return event?.imageUrls?.length ? event.imageUrls : [FALLBACK_EVENT_IMAGE];
}

export default function UpcomingRavesSection({
  headingLinkTo = "/book-artist",
  headingLinkLabel = "Create your own experience",
}) {
  const { user } = useAuth();
  const toast = useToast();
  const [events, setEvents] = useState([]);
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [seatType, setSeatType] = useState("STANDARD");
  const [photoIndex, setPhotoIndex] = useState(0);

  const selectedImages = useMemo(() => eventImages(selected), [selected]);

  useEffect(() => {
    listPublicEvents()
      .then(setEvents)
      .catch((err) => toast.error(getErrorMessage(err, "Could not load upcoming events")))
      .finally(() => setLoading(false));
  }, []);

  useEffect(() => {
    setPhotoIndex(0);
  }, [selected?.id]);

  useEffect(() => {
    if (!selected || selectedImages.length < 2) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setPhotoIndex((current) => (current + 1) % selectedImages.length);
    }, 4000);
    return () => window.clearInterval(timer);
  }, [selected, selectedImages]);

  async function openDetails(event) {
    setSeatType("STANDARD");
    setPhotoIndex(0);
    try {
      setSelected(await getPublicEvent(event.id));
    } catch {
      setSelected(event);
    }
  }

  function bookTicket() {
    toast.info("Feature coming soon");
  }

  return (
    <div className="upcoming-raves">
      <div className="section-heading story-events-heading" id="upcoming-events">
        <div>
          <span className="story-kicker">Live calendar</span>
          <h2>Never miss a rave.</h2>
          <p>Buy tickets for the next Rave Club Morocco night — early bird, standard or VIP.</p>
        </div>
        {headingLinkTo && (
          <Link className="story-link light" to={headingLinkTo}>
            {headingLinkLabel} <span>↗</span>
          </Link>
        )}
      </div>

      {loading ? <Loading label="Loading events..." /> : events.length === 0 ? (
        <div className="empty">No public events are scheduled yet. Check back soon.</div>
      ) : (
        <EventExperienceCarousel events={events} onDetails={openDetails} />
      )}

      {selected && (
        <Modal title={selected.name} onClose={() => setSelected(null)}>
          <div className="experience-detail">
            <div className="experience-detail-gallery">
              {selectedImages.map((src, index) => (
                <img
                  key={`${src}-${index}`}
                  src={src}
                  alt={`${selected.name} photo ${index + 1}`}
                  className={index === photoIndex ? "is-active" : ""}
                />
              ))}
              {selectedImages.length > 1 && (
                <div className="experience-detail-dots">
                  {selectedImages.map((src, index) => (
                    <button
                      key={`${src}-dot-${index}`}
                      type="button"
                      className={index === photoIndex ? "is-active" : ""}
                      onClick={() => setPhotoIndex(index)}
                      aria-label={`Show photo ${index + 1}`}
                    />
                  ))}
                </div>
              )}
            </div>

            <div className="experience-detail-meta">
              <StatusBadge value={selected.status} />
              <span>{selected.enrolled ?? selected.actualAttendance ?? 0}/{selected.capacity} enrolled</span>
            </div>

            {selected.description && <p className="experience-detail-blurb">{selected.description}</p>}

            <dl className="request-details">
              <div>
                <dt>Theme of the party</dt>
                <dd>{selected.theme || "To be announced"}</dd>
              </div>
              <div>
                <dt>Artist of the night</dt>
                <dd>{selected.artistName || "Line-up coming soon"}</dd>
              </div>
              <div>
                <dt>When</dt>
                <dd>{formatDate(selected.date)} · {selected.startTime?.slice(0, 5)} – {selected.endTime?.slice(0, 5)}</dd>
              </div>
              <div>
                <dt>Where</dt>
                <dd>{selected.location}</dd>
              </div>
              <div>
                <dt>Rules of the event</dt>
                <dd>{selected.rules || "Standard venue rules apply."}</dd>
              </div>
            </dl>

            {selectedImages.length > 1 && (
              <div className="experience-detail-thumbs">
                {selectedImages.map((src, index) => (
                  <button
                    key={`${src}-thumb-${index}`}
                    type="button"
                    className={index === photoIndex ? "is-active" : ""}
                    onClick={() => setPhotoIndex(index)}
                  >
                    <img src={src} alt="" />
                  </button>
                ))}
              </div>
            )}

            <div className="seat-picker">
              <h3>Book a ticket</h3>
              <p className="subtitle">Tickets are issued to {user?.name} · {user?.email}</p>
              <div className="seat-options">
                {seatTypes.map((seat) => (
                  <button
                    key={seat.id}
                    type="button"
                    className={`seat-option${seatType === seat.id ? " is-active" : ""}`}
                    onClick={() => setSeatType(seat.id)}
                  >
                    <strong>{seat.label}</strong>
                    <span>€{seatPrice(selected, seat.id).toLocaleString()}</span>
                    <small>{seat.hint}</small>
                  </button>
                ))}
              </div>
              <button className="btn" type="button" onClick={bookTicket}>
                {`Book ${seatType.replaceAll("_", " ").toLowerCase()} ticket`}
              </button>
            </div>
          </div>
        </Modal>
      )}
    </div>
  );
}
