import { useCallback, useEffect, useState } from "react";
import { Link } from "react-router-dom";
import FadeIn from "../../components/FadeIn.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { INSTAGRAM } from "../../data/club.js";
import { listPublicEvents } from "../../services/artistBookingRequestService.js";
import { eventSlot } from "../../utils/clubTime.js";
import { eventPhotos } from "../../utils/photos.js";
import { canReserve } from "../../utils/ticketTypes.js";

const startsAt = (night) => eventSlot(night).startsAt;

export default function Nights() {
  const { t } = useLanguage();
  const [state, setState] = useState("loading");
  const [nights, setNights] = useState([]);

  const load = useCallback(() => {
    setState("loading");
    listPublicEvents()
      .then((found) => {
        setNights([...found].sort((a, b) => startsAt(a).localeCompare(startsAt(b))));
        setState(found.length > 0 ? "ready" : "empty");
      })
      .catch(() => setState("error"));
  }, []);

  useEffect(load, [load]);

  const firstOnSale = nights.find(canReserve);

  return (
    <section className="page">
      <header className="page-head">
        <h1>{t("nights.title")}</h1>
        <p className="lead">{t("nights.intro")}</p>
      </header>
      {state === "loading" && (
        <div className="nights-state glass glass-box" role="status">
          <p>{t("nights.loading")}</p>
        </div>
      )}
      {state === "empty" && (
        <div className="nights-state glass glass-box">
          <h2>{t("nights.emptyTitle")}</h2>
          <p>{t("nights.emptyText")}</p>
          <a className="button" href={INSTAGRAM}>{t("home.followInstagram")}</a>
        </div>
      )}
      {state === "error" && (
        <div className="nights-state glass glass-box" role="alert">
          <p>{t("nights.loadError")}</p>
          <button type="button" className="button" onClick={load}>{t("common.tryAgain")}</button>
        </div>
      )}
      {state === "ready" && (
        <div className="nights">
          {nights.map((night) => <NightCard key={night.id} night={night} main={night === firstOnSale} />)}
        </div>
      )}
    </section>
  );
}

/** Both links open the page of the night. Only the first night on sale has the white button. */
function NightCard({ night, main }) {
  const { t, formatNight, fromPrice } = useLanguage();
  const action = t(canReserve(night) ? "nights.reserve" : "nights.details");

  return (
    <FadeIn as="article" className="night-card glass">
      <img src={eventPhotos(night)[0]} alt="" loading="lazy" />
      <div className="night-card-text">
        <p className="night-card-date"><time dateTime={startsAt(night)}>{formatNight(night)}</time></p>
        <h2>{night.name}</h2>
        <p>{[night.artistName, night.location].filter(Boolean).join(", ")}</p>
        {night.description && <p className="night-card-about">{night.description}</p>}
        <div className="night-card-actions">
          <p>{night.soldOut ? t("nights.soldOut") : fromPrice(night)}</p>
          <Link
            className={main ? "button button-main" : "button"}
            to={`/reserve/${night.id}`}
            aria-label={`${action}: ${night.name}`}
          >
            {action}
          </Link>
        </div>
      </div>
    </FadeIn>
  );
}
