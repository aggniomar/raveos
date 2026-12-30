import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { INSTAGRAM } from "../data/club.js";
import { useLanguage } from "../context/LanguageContext.jsx";
import { listPublicEvents } from "../services/artistBookingRequestService.js";
import { eventSlot } from "../utils/clubTime.js";
import { typesOnSale } from "../utils/ticketTypes.js";

const startsAt = (night) => eventSlot(night).startsAt;

/** The server sends the nights that are not over, by day. Two on the same day still need their time. */
function firstOf(nights) {
  return [...nights].sort((a, b) => startsAt(a).localeCompare(startsAt(b)))[0];
}

export default function NextNight() {
  const { t } = useLanguage();
  const [state, setState] = useState("loading");
  const [night, setNight] = useState(null);

  const load = useCallback(() => {
    setState("loading");
    listPublicEvents()
      .then((nights) => {
        setNight(firstOf(nights));
        setState(nights.length > 0 ? "ready" : "empty");
      })
      .catch(() => setState("error"));
  }, []);

  useEffect(load, [load]);

  return (
    <section className="night glass" aria-label={t("home.nextNight")} aria-live="polite">
      {state === "ready" && <Night night={night} />}
      {state === "empty" && (
        <div className="night-state">
          <h2>{t("home.noNightTitle")}</h2>
          <p>{t("home.noNightText")}</p>
          <a className="button" href={INSTAGRAM}>{t("home.followInstagram")}</a>
        </div>
      )}
      {state === "loading" && (
        <div className="night-state">
          <p className="label">{t("home.nextNight")}</p>
          <p>{t("common.loading")}</p>
        </div>
      )}
      {state === "error" && (
        <div className="night-state">
          <p>{t("nights.loadError")}</p>
          <button type="button" className="button" onClick={load}>{t("common.tryAgain")}</button>
        </div>
      )}
    </section>
  );
}

function Night({ night }) {
  const { t, formatNight, fromPrice } = useLanguage();
  const canReserve = !night.soldOut && typesOnSale(night).length > 0;

  return (
    <div className="night-state night-ready">
      <div className="night-when">
        <p className="label">{t("home.nextNight")}</p>
        <p className="night-date"><time dateTime={startsAt(night)}>{formatNight(night)}</time></p>
      </div>
      <div className="night-what">
        <h2>{night.name}</h2>
        <p>{[night.artistName, night.location].filter(Boolean).join(", ")}</p>
      </div>
      <p className="night-price">{night.soldOut ? t("nights.soldOut") : fromPrice(night)}</p>
      <div className="night-actions">
        {canReserve && <Link className="button button-main" to={`/reserve/${night.id}`}>{t("home.reserve")}</Link>}
        <Link className="button" to="/join-party">{t("home.allNights")}</Link>
      </div>
    </div>
  );
}
