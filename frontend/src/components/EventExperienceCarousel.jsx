import { useEffect, useState } from "react";
import EventExperienceCard from "./EventExperienceCard.jsx";
import { loadPreferences } from "../utils/uiPreferences.js";

function slotFor(index, active, length) {
  if (length <= 1) {
    return index === active ? 0 : null;
  }
  let delta = (index - active + length) % length;
  if (delta > length / 2) {
    delta -= length;
  }
  if (Math.abs(delta) > 1) {
    return null;
  }
  return delta;
}

export default function EventExperienceCarousel({ events, onDetails }) {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);
  const count = events.length;

  useEffect(() => {
    setActive(0);
  }, [count]);

  useEffect(() => {
    if (count < 2 || paused || loadPreferences().reducedMotion) {
      return undefined;
    }
    const timer = window.setInterval(() => {
      setActive((current) => (current + 1) % count);
    }, 4500);
    return () => window.clearInterval(timer);
  }, [count, paused]);

  function go(step) {
    setActive((current) => (current + step + count) % count);
  }

  return (
    <div
      className="experience-stage"
      onMouseEnter={() => setPaused(true)}
      onMouseLeave={() => setPaused(false)}
    >
      {count > 1 && (
        <button className="experience-nav is-prev" type="button" onClick={() => go(-1)} aria-label="Previous event">
          ‹
        </button>
      )}

      <div className="experience-viewport">
        {events.map((event, index) => {
          const slot = slotFor(index, active, count);
          if (slot === null) {
            return null;
          }
          const position = slot === 0 ? "is-active" : slot < 0 ? "is-prev" : "is-next";
          return (
            <div
              key={event.id}
              className={`experience-slide ${position}`}
              onClick={slot === 0 ? undefined : () => setActive(index)}
            >
              <EventExperienceCard event={event} onDetails={onDetails} />
            </div>
          );
        })}
      </div>

      {count > 1 && (
        <button className="experience-nav is-next" type="button" onClick={() => go(1)} aria-label="Next event">
          ›
        </button>
      )}

      {count > 1 && (
        <div className="experience-stage-dots">
          {events.map((event, index) => (
            <button
              key={`${event.id}-dot`}
              type="button"
              className={index === active ? "is-active" : ""}
              onClick={() => setActive(index)}
              aria-label={`Show ${event.name}`}
            />
          ))}
        </div>
      )}
    </div>
  );
}
