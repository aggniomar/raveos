import { useEffect, useState } from "react";
import StatusBadge from "./StatusBadge.jsx";
import { fromPrice } from "../utils/money.js";

function formatDate(value) {
  return value
    ? new Intl.DateTimeFormat("en", { dateStyle: "long" }).format(new Date(`${value}T12:00:00`))
    : "Date to be announced";
}

export default function EventExperienceCard({ event, onDetails }) {
  const images = event.imageUrls?.length
    ? event.imageUrls
    : ["https://images.unsplash.com/photo-1470229722913-7c0e2dbbafd3?auto=format&fit=crop&w=1400&q=80"];
  const [index, setIndex] = useState(0);

  useEffect(() => {
    if (images.length < 2) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setIndex((current) => (current + 1) % images.length);
    }, 3800);
    return () => window.clearInterval(timer);
  }, [images.length]);

  return (
    <article className="experience-card">
      <div className="experience-gallery">
        {images.map((src, imageIndex) => (
          <img
            key={src}
            src={src}
            alt=""
            className={imageIndex === index ? "is-active" : ""}
          />
        ))}
        <div className="experience-gallery-dots">
          {images.map((src, imageIndex) => (
            <button
              key={`${src}-dot`}
              type="button"
              className={imageIndex === index ? "is-active" : ""}
              onClick={() => setIndex(imageIndex)}
              aria-label={`Show image ${imageIndex + 1}`}
            />
          ))}
        </div>
      </div>
      <div className="experience-copy">
        <div className="experience-kicker">
          <span>{event.theme || "Live experience"}</span>
          <StatusBadge value={event.status} />
        </div>
        <h3>{event.name}</h3>
        <p>{event.description || "More details will be announced soon."}</p>
        <div className="event-meta">
          <span>{formatDate(event.date)}</span>
          <span>{event.startTime?.slice(0, 5)} – {event.endTime?.slice(0, 5)}</span>
          <span>{event.location}</span>
        </div>
        <div className="experience-stats">
          {event.soldOut && <strong>Sold out</strong>}
          <span>{fromPrice(event)}</span>
        </div>
        <button className="btn" type="button" onClick={() => onDetails(event)}>
          More details
        </button>
      </div>
    </article>
  );
}
