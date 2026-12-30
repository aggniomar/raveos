import { useCallback, useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm, useWatch } from "react-hook-form";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { getPublicEvent } from "../../services/artistBookingRequestService.js";
import { createReservation, keepReceipt } from "../../services/reservationService.js";
import { eventSlot, hasEnded } from "../../utils/clubTime.js";
import { eventPhotos } from "../../utils/photos.js";
import { newRequestKey } from "../../utils/requestKey.js";
import { ticketTypeText, typesOnSale } from "../../utils/ticketTypes.js";

const MOST_TICKETS = 6;

/** The text that explains why nobody can reserve, or null. */
function whyClosed(event) {
  if (hasEnded(event)) {
    return "reserve.over";
  }
  if (event.soldOut) {
    return "reserve.soldOut";
  }
  return typesOnSale(event).length === 0 ? "reserve.notOnSale" : null;
}

/** One night: everything about it, beside the form. */
export default function Reserve() {
  const { eventId } = useParams();
  const { t, serverError, formatNight } = useLanguage();
  const [event, setEvent] = useState(null);
  const [problem, setProblem] = useState(null);

  const load = useCallback(() => {
    setEvent(null);
    setProblem(null);
    getPublicEvent(eventId).then(setEvent).catch(setProblem);
  }, [eventId]);

  useEffect(load, [load]);

  if (!event) {
    return (
      <section className="page">
        <header className="page-head"><h1>{t("reserve.title")}</h1></header>
        {problem ? (
          <div className="notice" role="alert">
            <p>{serverError(problem, t("reserve.loadError"))}</p>
            <div className="actions">
              {problem.response?.status !== 404 && (
                <button type="button" className="button" onClick={load}>{t("common.tryAgain")}</button>
              )}
              <Link className="button" to="/join-party">{t("reserve.seeNights")}</Link>
            </div>
          </div>
        ) : <p className="notice" role="status">{t("reserve.loading")}</p>}
      </section>
    );
  }

  const closed = whyClosed(event);
  return (
    <section className="page">
      <header className="page-head">
        <h1>{event.name}</h1>
        <p className="lead">
          <time dateTime={eventSlot(event).startsAt}>{formatNight(event)}</time>, {event.location}
        </p>
      </header>
      <div className="split">
        {closed ? (
          <>
            <div className="glass glass-box closed">
              <h2>{t(closed)}</h2>
              <Link className="button" to="/join-party">{t("reserve.seeNights")}</Link>
            </div>
            <NightPanel event={event} />
          </>
        ) : <Order event={event} />}
      </div>
    </section>
  );
}

function hours({ startTime, endTime }) {
  return [startTime, endTime].filter(Boolean).map((time) => time.slice(0, 5)).join(" – ");
}

function NightPanel({ event, children }) {
  const { t, formatDay } = useLanguage();
  const [first, ...others] = eventPhotos(event);

  return (
    <aside className="night-panel glass" aria-label={t("reserve.night")}>
      <img src={first} alt={t("photos.night", { name: event.name })} />
      <div className="night-panel-text">
        {event.description && <p className="own-lines">{event.description}</p>}
        <dl className="facts">
          <div><dt>{t("nights.when")}</dt><dd>{formatDay(event.date)}, {hours(event)}</dd></div>
          <div><dt>{t("nights.where")}</dt><dd>{event.location}</dd></div>
          <div><dt>{t("nights.artist")}</dt><dd>{event.artistName || t("nights.artistToCome")}</dd></div>
          {event.theme && <div><dt>{t("nights.theme")}</dt><dd>{event.theme}</dd></div>}
          {children}
        </dl>
        {event.rules && (
          <div className="night-rules">
            <h3>{t("nights.rules")}</h3>
            <p className="own-lines">{event.rules}</p>
          </div>
        )}
        {others.length > 0 && (
          <div className="night-photos">
            {others.map((photo) => (
              <img key={photo} src={photo} alt={t("photos.night", { name: event.name })} loading="lazy" />
            ))}
          </div>
        )}
      </div>
    </aside>
  );
}

/** The form, then its summary. The values stay when the visitor goes back to change them. */
function Order({ event }) {
  const { user } = useAuth();
  const { t, money } = useLanguage();
  const [searchParams] = useSearchParams();
  const types = typesOnSale(event);
  const asked = types.find((type) => type.id === searchParams.get("type")) || types[0];
  const form = useForm({
    defaultValues: { ticketType: asked.id, quantity: "1", name: user?.name || "", phone: "", privacyAccepted: false },
  });
  const [ticketType, quantity] = useWatch({ control: form.control, name: ["ticketType", "quantity"] });
  const [order, setOrder] = useState(null);
  const chosen = types.find((type) => type.id === ticketType) || asked;
  const tickets = `${quantity} x ${t(ticketTypeText(chosen.id))}`;
  const total = money(Number(quantity) * Number(event[chosen.priceField]));

  function showSummary(values) {
    setOrder({
      eventId: event.id,
      ticketType: values.ticketType,
      quantity: Number(values.quantity),
      name: values.name.trim(),
      phone: values.phone.trim(),
      privacyAccepted: values.privacyAccepted,
    });
  }

  return (
    <>
      {/* The summary stays in the page, hidden, so an order sent twice keeps its key. */}
      <Summary event={event} order={order} tickets={tickets} total={total} onChange={() => setOrder(null)} />
      {!order && <OrderForm event={event} types={types} form={form} onSubmit={showSummary} />}
      <NightPanel event={event}>
        <div><dt>{t("reserve.tickets")}</dt><dd>{tickets}</dd></div>
        <div className="facts-total" aria-live="polite"><dt>{t("reserve.total")}</dt><dd>{total}</dd></div>
      </NightPanel>
    </>
  );
}

function OrderForm({ event, types, form, onSubmit }) {
  const { t, ticketPrice } = useLanguage();
  const { register, handleSubmit, formState: { errors } } = form;
  const [beforeLink, afterLink] = t("reserve.acceptPrivacy").split("{link}");

  return (
    <div className="glass glass-box">
      <h2>{t("reserve.title")}</h2>
      <form className="form" onSubmit={handleSubmit(onSubmit)} noValidate>
        <fieldset className="form-field">
          <legend>{t("reserve.ticketType")}</legend>
          {types.map((type) => (
            <label className="choice choice-box" key={type.id}>
              <input type="radio" value={type.id} {...register("ticketType")} />
              <span>{t(ticketTypeText(type.id))}</span>
              <span>{ticketPrice(event[type.priceField])}</span>
            </label>
          ))}
        </fieldset>
        <div className="form-field">
          <label htmlFor="quantity">{t("reserve.quantity")}</label>
          <select id="quantity" aria-describedby="quantity-help" {...register("quantity")}>
            {Array.from({ length: MOST_TICKETS }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
          </select>
          <p className="form-help" id="quantity-help">{t("reserve.quantityHelp")}</p>
        </div>
        <div className="form-field">
          <label htmlFor="name">{t("reserve.name")}</label>
          <input
            id="name"
            autoComplete="name"
            maxLength={80}
            aria-invalid={Boolean(errors.name)}
            aria-describedby={errors.name && "name-error"}
            {...register("name", { validate: (value) => value.trim().length >= 2 })}
          />
          {errors.name && <p className="form-error" id="name-error">{t("reserve.nameError")}</p>}
        </div>
        <div className="form-field">
          <label htmlFor="phone">{t("reserve.phone")}</label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            aria-invalid={Boolean(errors.phone)}
            aria-describedby={errors.phone && "phone-error"}
            {...register("phone", { validate: (value) => value.replace(/\D/g, "").length >= 8 })}
          />
          {errors.phone && <p className="form-error" id="phone-error">{t("reserve.phoneError")}</p>}
        </div>
        <div className="form-field">
          <label className="choice">
            <input
              type="checkbox"
              aria-invalid={Boolean(errors.privacyAccepted)}
              aria-describedby={errors.privacyAccepted && "privacy-error"}
              {...register("privacyAccepted", { required: true })}
            />
            <span>{beforeLink}<Link to="/privacy" target="_blank">{t("reserve.privacyLink")}</Link>{afterLink}</span>
          </label>
          {errors.privacyAccepted && <p className="form-error" id="privacy-error">{t("reserve.privacyError")}</p>}
        </div>
        <button className="button button-main button-wide" type="submit">{t("reserve.toSummary")}</button>
      </form>
    </div>
  );
}

function Summary({ event, order, tickets, total, onChange }) {
  const { t, serverError, formatDay } = useLanguage();
  const navigate = useNavigate();
  const title = useRef(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // Set at once, while the state above waits for the next drawing: a double click is faster than that.
  const busy = useRef(false);
  const lastRequest = useRef({ content: null, key: null });

  // The form is replaced by the summary: whoever uses a keyboard or a screen reader goes on from its title.
  useEffect(() => {
    setError("");
    title.current?.focus();
  }, [order]);

  /** The same order keeps its key, so sending it again cannot reserve twice. */
  function keyFor(content) {
    if (lastRequest.current.content !== content) {
      lastRequest.current = { content, key: newRequestKey() };
    }
    return lastRequest.current.key;
  }

  async function send() {
    if (busy.current) {
      return;
    }
    busy.current = true;
    setSending(true);
    setError("");
    try {
      const receipt = await createReservation({ ...order, requestKey: keyFor(JSON.stringify(order)) });
      keepReceipt(receipt);
      let blocked = false;
      if (receipt.whatsappUrl) {
        const opened = window.open(receipt.whatsappUrl, "_blank");
        blocked = !opened;
        if (opened) {
          opened.opener = null;
        }
      }
      navigate("/reservation", { replace: true, state: { blocked } });
    } catch (err) {
      setError(serverError(err, t("reserve.saveError")));
      busy.current = false;
      setSending(false);
    }
  }

  if (!order) {
    return null;
  }
  return (
    <section className="glass glass-box" aria-label={t("reserve.summary")}>
      <h2 ref={title} tabIndex={-1}>{t("reserve.summary")}</h2>
      <dl className="facts">
        <div><dt>{t("reserve.night")}</dt><dd>{event.name}</dd></div>
        <div><dt>{t("reserve.when")}</dt><dd>{formatDay(event.date)}, {event.startTime?.slice(0, 5)}</dd></div>
        <div><dt>{t("reserve.where")}</dt><dd>{event.location}</dd></div>
        <div><dt>{t("reserve.tickets")}</dt><dd>{tickets}</dd></div>
        <div className="facts-total"><dt>{t("reserve.total")}</dt><dd>{total}</dd></div>
        <div><dt>{t("reserve.name")}</dt><dd>{order.name}</dd></div>
        <div><dt>{t("reserve.phone")}</dt><dd>{order.phone}</dd></div>
      </dl>
      <div className="form">
        {event.rules && (
          <div>
            <h3>{t("nights.rules")}</h3>
            <p className="own-lines">{event.rules}</p>
          </div>
        )}
        <p>{t("reserve.holdNote")}</p>
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="button" disabled={sending} onClick={send}>
            {t(sending ? "reserve.saving" : "reserve.confirm")}
          </button>
          <button className="button" type="button" disabled={sending} onClick={onChange}>{t("reserve.change")}</button>
        </div>
      </div>
    </section>
  );
}
