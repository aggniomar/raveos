import { Link, useLocation } from "react-router-dom";
import { lastReceipt } from "../../services/reservationService.js";
import { formatDay, formatMoment } from "../../utils/clubTime.js";
import { money } from "../../utils/money.js";
import { ticketTypeLabel } from "../../utils/ticketTypes.js";

export default function ReservationSaved() {
  const { state } = useLocation();
  const receipt = lastReceipt();

  if (!receipt) {
    return (
      <div className="reserve-page">
        <h1 className="page-title">Your reservation</h1>
        <div className="panel">
          <p>There is no reservation in this browser window.</p>
          <Link className="btn" to="/join-party">See the events</Link>
        </div>
      </div>
    );
  }

  return (
    <div className="reserve-page">
      <h1 className="page-title">Your seats are held</h1>
      <div className="panel">
        <p>Your reference</p>
        <p className="reserve-reference">{receipt.reference}</p>
        {receipt.whatsappUrl ? (
          <>
            {state?.blocked && <p role="alert">WhatsApp did not open. Use the button below.</p>}
            <p>Send the message on WhatsApp so the team can confirm your reservation.</p>
            <a className="btn" href={receipt.whatsappUrl} target="_blank" rel="noopener noreferrer">
              {state?.blocked ? "Open WhatsApp" : "Open WhatsApp again"}
            </a>
          </>
        ) : <p>Keep this reference and give it to the club&apos;s team to confirm your reservation.</p>}
        <dl className="request-details">
          <div><dt>Event</dt><dd>{receipt.eventName}</dd></div>
          <div><dt>When</dt><dd>{formatDay(receipt.date)}, {receipt.startTime?.slice(0, 5)}</dd></div>
          <div><dt>Where</dt><dd>{receipt.location}</dd></div>
          <div><dt>Tickets</dt><dd>{`${receipt.quantity} x ${ticketTypeLabel(receipt.ticketType)}`}</dd></div>
          <div><dt>Total</dt><dd>{money(receipt.total)}</dd></div>
          <div><dt>Name</dt><dd>{receipt.name}</dd></div>
          {receipt.expiresAt && <div><dt>Held until</dt><dd>{formatMoment(receipt.expiresAt)}</dd></div>}
        </dl>
      </div>
    </div>
  );
}
