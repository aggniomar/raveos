import { Link, useLocation } from "react-router-dom";
import FadeIn from "../../components/FadeIn.jsx";
import SavedReference from "../../components/SavedReference.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { lastReceipt } from "../../services/reservationService.js";
import { ticketTypeText } from "../../utils/ticketTypes.js";

export default function ReservationSaved() {
  const { state } = useLocation();
  const { t, money, formatDay, formatMoment } = useLanguage();
  const receipt = lastReceipt();

  if (!receipt) {
    return (
      <section className="page">
        <header className="page-head"><h1>{t("saved.emptyTitle")}</h1></header>
        <div className="nights-state glass glass-box">
          <p>{t("saved.emptyText")}</p>
          <Link className="button" to="/join-party">{t("saved.seeNights")}</Link>
        </div>
      </section>
    );
  }

  return (
    <section className="page">
      <header className="page-head"><h1>{t("saved.title")}</h1></header>
      <div className="ticket">
        <FadeIn className="ticket-main glass">
          {state?.blocked && <p className="form-message" role="alert">{t("saved.blocked")}</p>}
          <SavedReference
            reference={receipt.reference}
            url={receipt.whatsappUrl}
            send="saved.sendWhatsapp"
            keep="saved.keepReference"
            openText={state?.blocked ? "saved.openWhatsapp" : "saved.openWhatsappAgain"}
          />
        </FadeIn>
        <FadeIn as="dl" className="ticket-facts glass facts">
          <div><dt>{t("reserve.night")}</dt><dd>{receipt.eventName}</dd></div>
          <div><dt>{t("reserve.when")}</dt><dd>{formatDay(receipt.date)}, {receipt.startTime?.slice(0, 5)}</dd></div>
          <div><dt>{t("reserve.where")}</dt><dd>{receipt.location}</dd></div>
          <div><dt>{t("reserve.tickets")}</dt><dd>{`${receipt.quantity} x ${t(ticketTypeText(receipt.ticketType))}`}</dd></div>
          <div className="facts-total"><dt>{t("reserve.total")}</dt><dd>{money(receipt.total)}</dd></div>
          <div><dt>{t("reserve.name")}</dt><dd>{receipt.name}</dd></div>
          {receipt.expiresAt && <div><dt>{t("saved.heldUntil")}</dt><dd>{formatMoment(receipt.expiresAt)}</dd></div>}
        </FadeIn>
      </div>
    </section>
  );
}
