import { useEffect, useRef, useState } from "react";
import { Link, useNavigate, useParams, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Loading from "../../components/Loading.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { getPublicEvent } from "../../services/artistBookingRequestService.js";
import { getErrorMessage } from "../../services/api.js";
import { createReservation, keepReceipt } from "../../services/reservationService.js";
import { formatDay, hasEnded } from "../../utils/clubTime.js";
import { money, ticketPrice } from "../../utils/money.js";
import { newRequestKey } from "../../utils/requestKey.js";
import { ticketTypeLabel, typesOnSale } from "../../utils/ticketTypes.js";

const MOST_TICKETS = 6;

function whyClosed(event) {
  if (hasEnded(event)) {
    return "This event is over.";
  }
  if (event.soldOut) {
    return "Sold out";
  }
  return typesOnSale(event).length === 0 ? "Tickets are not on sale yet." : null;
}

export default function Reserve() {
  const { eventId } = useParams();
  const [event, setEvent] = useState(null);
  const [problem, setProblem] = useState("");

  useEffect(() => {
    getPublicEvent(eventId)
      .then(setEvent)
      .catch((err) => setProblem(getErrorMessage(err, "Could not load this event")));
  }, [eventId]);

  if (!event && !problem) {
    return <Loading label="Loading the event..." />;
  }
  const closed = problem || whyClosed(event);
  return (
    <div className="reserve-page">
      <h1 className="page-title">{event ? `Reserve · ${event.name}` : "Reserve"}</h1>
      {event && (
        <p className="subtitle">{formatDay(event.date)}, {event.startTime?.slice(0, 5)} · {event.location}</p>
      )}
      {closed ? (
        <div className="panel">
          <p>{closed}</p>
          <Link className="btn secondary" to="/join-party">See the events</Link>
        </div>
      ) : <ReservationForm event={event} />}
    </div>
  );
}

function ReservationForm({ event }) {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const types = typesOnSale(event);
  const asked = types.find((type) => type.id === searchParams.get("type")) || types[0];
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: { ticketType: asked.id, quantity: "1", name: user?.name || "", phone: "", privacyAccepted: false },
  });
  const [order, setOrder] = useState(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  // Set at once, while the state above waits for the next drawing: a double click is faster than that.
  const busy = useRef(false);
  const lastRequest = useRef({ content: null, key: null });

  function showSummary(values) {
    setError("");
    setOrder({
      eventId: event.id,
      ticketType: values.ticketType,
      quantity: Number(values.quantity),
      name: values.name.trim(),
      phone: values.phone.trim(),
      privacyAccepted: values.privacyAccepted,
    });
  }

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
      setError(getErrorMessage(err, "Could not save the reservation. Please try again."));
      busy.current = false;
      setSending(false);
    }
  }

  if (order) {
    const type = types.find((item) => item.id === order.ticketType);
    return (
      <section className="panel" aria-label="Summary">
        <h2>Summary</h2>
        <dl className="request-details">
          <div><dt>Event</dt><dd>{event.name}</dd></div>
          <div><dt>When</dt><dd>{formatDay(event.date)}, {event.startTime?.slice(0, 5)}</dd></div>
          <div><dt>Where</dt><dd>{event.location}</dd></div>
          <div><dt>Tickets</dt><dd>{`${order.quantity} x ${ticketTypeLabel(order.ticketType)}`}</dd></div>
          <div><dt>Total</dt><dd>{money(order.quantity * Number(event[type.priceField]))}</dd></div>
          <div><dt>Name</dt><dd>{order.name}</dd></div>
          <div><dt>Phone</dt><dd>{order.phone}</dd></div>
        </dl>
        <p className="subtitle">Nothing is paid online. Your seats are held for up to 24 hours while the team confirms.</p>
        {error && <p className="error" role="alert">{error}</p>}
        <div className="row-actions">
          <button className="btn" type="button" disabled={sending} onClick={send}>
            {sending ? "Saving..." : "Confirm on WhatsApp"}
          </button>
          <button className="btn secondary" type="button" disabled={sending} onClick={() => setOrder(null)}>Change</button>
        </div>
      </section>
    );
  }

  return (
    <form className="panel" onSubmit={handleSubmit(showSummary)} noValidate>
      <fieldset className="reserve-types">
        <legend>Ticket</legend>
        {types.map((type) => (
          <label key={type.id}>
            <input type="radio" value={type.id} {...register("ticketType")} />
            <strong>{type.label}</strong>
            <span>{ticketPrice(event[type.priceField])}</span>
          </label>
        ))}
      </fieldset>
      <div className="form-grid">
        <div className="field">
          <label htmlFor="quantity">Number of tickets</label>
          <select id="quantity" {...register("quantity")}>
            {Array.from({ length: MOST_TICKETS }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
          </select>
        </div>
        <div className="field">
          <label htmlFor="name">Name</label>
          <input
            id="name"
            autoComplete="name"
            maxLength={80}
            {...register("name", { validate: (value) => value.trim().length >= 2 || "Please enter your name" })}
          />
          {errors.name && <span className="error">{errors.name.message}</span>}
        </div>
        <div className="field">
          <label htmlFor="phone">Phone</label>
          <input
            id="phone"
            type="tel"
            autoComplete="tel"
            maxLength={30}
            {...register("phone", {
              validate: (value) => value.replace(/\D/g, "").length >= 8 || "Please enter your phone number",
            })}
          />
          {errors.phone && <span className="error">{errors.phone.message}</span>}
        </div>
        <div className="field full">
          <label className="reserve-privacy">
            <input type="checkbox" {...register("privacyAccepted", { required: "Please accept the privacy policy" })} />
            <span>I accept the <Link to="/privacy" target="_blank">privacy policy</Link></span>
          </label>
          {errors.privacyAccepted && <span className="error">{errors.privacyAccepted.message}</span>}
        </div>
      </div>
      <button className="btn" type="submit">See the summary</button>
    </form>
  );
}
