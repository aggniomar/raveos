import { useCallback, useEffect, useRef, useState } from "react";
import { useLocation, useNavigate } from "react-router-dom";
import { useForm } from "react-hook-form";
import ArtistProfileForm from "../../components/ArtistProfileForm.jsx";
import FadeIn from "../../components/FadeIn.jsx";
import { Field } from "../../components/Field.jsx";
import SavedReference from "../../components/SavedReference.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { EMAIL } from "../../utils/patterns.js";
import {
  createArtistBookingRequest,
  listAvailableArtists,
  listMyArtistBookingRequests,
} from "../../services/artistBookingRequestService.js";
import { clubToday } from "../../utils/clubTime.js";
import { artistPhoto } from "../../utils/photos.js";

const STATUS = {
  PENDING: "artists.statusPending",
  CONFIRMED: "artists.statusConfirmed",
  DECLINED: "artists.statusDeclined",
};

const artistName = (artist) => artist.stageName || artist.name;

/** A list from the server: { state: "loading" | "ready" | "error", items, load }. */
function useList(read) {
  const [state, setState] = useState("loading");
  const [items, setItems] = useState([]);

  const load = useCallback(() => {
    read()
      .then((found) => {
        setItems(found);
        setState("ready");
      })
      .catch(() => setState("error"));
  }, [read]);

  useEffect(load, [load]);

  return { state, items, load };
}

function ListProblem({ text, onRetry }) {
  const { t } = useLanguage();
  return (
    <div className="nights-state glass glass-box" role="alert">
      <p>{text}</p>
      <button type="button" className="button" onClick={onRetry}>{t("common.tryAgain")}</button>
    </div>
  );
}

export default function BookArtist() {
  const { role, isAuthenticated } = useAuth();
  const { t } = useLanguage();
  const navigate = useNavigate();
  const { hash } = useLocation();
  const artists = useList(listAvailableArtists);
  const [myProfile, setMyProfile] = useState(null);
  const [profileReady, setProfileReady] = useState(false);
  const [chosen, setChosen] = useState(null);
  const [requestsSaved, setRequestsSaved] = useState(0);
  const chosenButton = useRef(null);
  const loadArtists = artists.load;

  // The profile is loaded after the page: go to it once its form is there.
  useEffect(() => {
    if (profileReady && hash === "#my-profile") {
      document.getElementById("my-profile")?.scrollIntoView();
    }
  }, [profileReady, hash]);

  // The list shows the artist's own profile too, so it follows every change of it.
  const showProfile = useCallback((profile) => {
    setMyProfile(profile);
    setProfileReady(true);
    loadArtists();
  }, [loadArtists]);

  function choose(artist, button) {
    if (!isAuthenticated) {
      navigate("/login", { state: { from: "/book-artist" } });
      return;
    }
    chosenButton.current = button;
    setChosen(artist);
  }

  function closePanel() {
    setChosen(null);
    chosenButton.current?.focus();
  }

  return (
    <>
      <header className="page-cover">
        <img src="/club/hero-side2.webp" alt={t("photos.decks")} width="1600" height="917" />
        <div className="page-cover-text">
          <h1>{t("artists.title")}</h1>
          <p className="lead">{t("artists.intro")}</p>
        </div>
      </header>
      <div className="page">
        {role === "ARTIST" && (
          <section className="page-part" id="my-profile">
            <h2>{t("artistProfile.title")}</h2>
            <ArtistProfileForm onProfile={showProfile} quiet={Boolean(chosen)} />
          </section>
        )}
        <section className={chosen ? "page-part roster has-panel" : "page-part roster"} aria-label={t("nav.artists")}>
          {chosen && (
            <RequestPanel
              key={chosen.id}
              artist={chosen}
              onClose={closePanel}
              onSaved={() => setRequestsSaved((count) => count + 1)}
            />
          )}
          {artists.state === "loading" && <div className="nights-state glass glass-box" role="status"><p>{t("artists.loading")}</p></div>}
          {artists.state === "error" && <ListProblem text={t("artists.loadError")} onRetry={artists.load} />}
          {artists.state === "ready" && artists.items.length === 0 && <div className="nights-state glass glass-box"><p>{t("artists.empty")}</p></div>}
          {artists.state === "ready" && artists.items.length > 0 && (
            <div className={chosen ? "nights nights-beside" : "nights"}>
              {artists.items.map((artist) => (
                <ArtistCard
                  key={artist.id}
                  artist={artist}
                  own={role === "ARTIST" && myProfile?.id === artist.id}
                  onChoose={choose}
                />
              ))}
            </div>
          )}
        </section>
        {/* The new key reads the list again after a request. */}
        {isAuthenticated && <MyRequests key={requestsSaved} />}
      </div>
    </>
  );
}

function ArtistCard({ artist, own, onChoose }) {
  const { isAuthenticated } = useAuth();
  const { t, money } = useLanguage();
  const name = artistName(artist);
  const action = t(isAuthenticated ? "artists.request" : "artists.signInToRequest");

  return (
    <FadeIn as="article" className="night-card artist-card glass">
      <img src={artistPhoto(artist)} alt={t("photos.portrait", { name })} loading="lazy" />
      <div className="night-card-text">
        <h2>{name}</h2>
        {artist.genre && <p>{artist.genre}</p>}
        {artist.description && <p className="own-lines artist-about">{artist.description}</p>}
        <div className="night-card-actions">
          <p>{t("artists.startingPrice")} <strong>{money(artist.bookingPrice)}</strong></p>
          {own ? <a className="button" href="#my-profile">{t("artistProfile.own")}</a> : (
            <button
              className="button"
              type="button"
              aria-label={`${action}: ${name}`}
              onClick={(event) => onChoose(artist, event.currentTarget)}
            >
              {action}
            </button>
          )}
        </div>
      </div>
    </FadeIn>
  );
}

function RequestPanel({ artist, onClose, onSaved }) {
  const { user } = useAuth();
  const { t, money, serverError } = useLanguage();
  const title = useRef(null);
  const [saved, setSaved] = useState(null);
  const [error, setError] = useState("");
  // Set at once: a double click is faster than the next drawing of the button.
  const sending = useRef(false);
  const { register, handleSubmit, formState: { errors, isSubmitting } } = useForm({
    defaultValues: {
      eventType: "", eventDate: "", location: "", expectedGuests: "", description: "", contactEmail: user?.email || "",
    },
  });
  const filled = (value) => value.trim() !== "";

  // On a phone the panel opens above the list: go to it.
  useEffect(() => {
    title.current.focus();
  }, [saved]);

  async function send(values) {
    if (sending.current) {
      return;
    }
    sending.current = true;
    setError("");
    try {
      setSaved(await createArtistBookingRequest({
        ...values,
        artistId: artist.id,
        expectedGuests: values.expectedGuests ? Number(values.expectedGuests) : null,
      }));
      onSaved();
    } catch (err) {
      setError(serverError(err, t("artists.sendError")));
    } finally {
      sending.current = false;
    }
  }

  const heading = saved ? t("artists.savedTitle") : t("artists.formTitle", { artist: artistName(artist) });
  return (
    <section className="request-panel glass glass-box" aria-label={heading}>
      <h2 ref={title} tabIndex={-1}>{heading}</h2>
      {saved ? (
        <>
          <SavedReference
            reference={saved.reference}
            url={saved.whatsappUrl}
            send="artists.savedWhatsapp"
            keep="artists.savedKeepReference"
          />
          <p>{t("artists.savedWhere")}</p>
          <div className="actions">
            <button className="button" type="button" onClick={onClose}>{t("common.close")}</button>
          </div>
        </>
      ) : (
        <>
          <p>{t("artists.startingPrice")} <strong>{money(artist.bookingPrice)}</strong></p>
          <form className="form" onSubmit={handleSubmit(send)} noValidate>
            <Field
              id="request-type"
              label={t("artists.eventType")}
              placeholder={t("artists.eventTypeExample")}
              maxLength={80}
              error={errors.eventType && t("artists.eventTypeError")}
              {...register("eventType", { validate: filled })}
            />
            <div className="form-row">
              <Field
                id="request-date"
                label={t("artists.date")}
                type="date"
                min={clubToday()}
                error={errors.eventDate && t("artists.dateError")}
                {...register("eventDate", { validate: (value) => value >= clubToday() })}
              />
              <Field
                id="request-guests"
                label={t("artists.guests")}
                type="number"
                min="1"
                {...register("expectedGuests")}
              />
            </div>
            <Field
              id="request-place"
              label={t("artists.place")}
              placeholder={t("artists.placeExample")}
              maxLength={160}
              error={errors.location && t("artists.placeError")}
              {...register("location", { validate: filled })}
            />
            <Field
              id="request-email"
              label={t("artists.email")}
              type="email"
              autoComplete="email"
              maxLength={120}
              error={errors.contactEmail && t("artists.emailError")}
              {...register("contactEmail", { required: true, pattern: EMAIL })}
            />
            <Field
              id="request-description"
              as="textarea"
              label={t("artists.description")}
              placeholder={t("artists.descriptionExample")}
              maxLength={1500}
              error={errors.description && t("artists.descriptionError")}
              {...register("description", { validate: (value) => value.trim().length >= 20 })}
            />
            {error && <p className="form-message" role="alert">{error}</p>}
            <div className="actions">
              <button className="button button-main" type="submit" disabled={isSubmitting}>
                {t(isSubmitting ? "artists.sending" : "artists.send")}
              </button>
              <button className="button" type="button" onClick={onClose}>{t("common.close")}</button>
            </div>
          </form>
        </>
      )}
    </section>
  );
}

function MyRequests() {
  const { t, money, formatDay } = useLanguage();
  const { state, items, load } = useList(listMyArtistBookingRequests);

  return (
    <section className="page-part">
      <h2>{t("artists.requestsTitle")}</h2>
      {state === "loading" && <div className="nights-state glass glass-box" role="status"><p>{t("common.loading")}</p></div>}
      {state === "error" && <ListProblem text={t("artists.requestsLoadError")} onRetry={load} />}
      {state === "ready" && items.length === 0 && <div className="nights-state glass glass-box"><p>{t("artists.requestsEmpty")}</p></div>}
      {state === "ready" && items.length > 0 && (
        <ul className="request-list">
          {items.map((request) => (
            <FadeIn as="li" key={request.id} className="glass glass-box">
              <h3>{request.artistName}</h3>
              <p className="request-status">{t(STATUS[request.status])}</p>
              <dl className="facts">
                {request.reference && <div><dt>{t("saved.reference")}</dt><dd>{request.reference}</dd></div>}
                <div><dt>{t("artists.eventType")}</dt><dd>{request.eventType}</dd></div>
                <div><dt>{t("artists.date")}</dt><dd>{formatDay(request.eventDate)}</dd></div>
                <div><dt>{t("artists.startingPrice")}</dt><dd>{money(request.quotedPrice)}</dd></div>
              </dl>
              {request.managerMessage && <p className="own-lines">{request.managerMessage}</p>}
              {!request.managerMessage && request.status === "PENDING" && <p>{t("artists.waiting")}</p>}
              {request.whatsappUrl && (
                <a className="button" href={request.whatsappUrl} target="_blank" rel="noopener noreferrer">
                  {t("saved.openWhatsapp")}
                </a>
              )}
            </FadeIn>
          ))}
        </ul>
      )}
    </section>
  );
}
