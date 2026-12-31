import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import Filters, { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Pager from "../../components/office/Pager.jsx";
import Status from "../../components/office/Status.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import {
  admitReservation,
  cancelReservation,
  confirmReservation,
  listReservations,
} from "../../services/reservationService.js";
import { ticketTypeName } from "../../utils/ticketTypes.js";
import { useAction } from "../../utils/useAction.js";
import { usePagedList } from "../../utils/usePagedList.js";

const STATUSES = ["PENDING", "VALID", "USED", "EXPIRED", "CANCELLED"];

export default function Reservations() {
  const { t, label } = useLanguage();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const list = usePagedList(listReservations);
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState(incoming ? "" : "PENDING");
  const [arriving, setArriving] = useState(null);
  const { run, busy, error, clear } = useAction();

  function search(text = query, wanted = status) {
    clear();
    list.load({ q: text.trim() || undefined, status: wanted || undefined });
  }

  useEffect(() => {
    const wanted = incoming ? "" : "PENDING";
    setQuery(incoming);
    setStatus(wanted);
    search(incoming, wanted);
  }, [incoming]);

  function typeQuery(text) {
    // Someone at the door gives a reference: it must be found whatever its status.
    if (!query && text) {
      setStatus("");
    }
    setQuery(text);
  }

  async function act(action, done) {
    await run(action, done, t("officeReservations.changeError"));
    // After a refusal too: someone else has probably changed it.
    setArriving(null);
    await list.reload();
  }

  async function askToCancel(item) {
    const sure = await toast.confirm(t("officeReservations.cancelConfirm", { reference: item.reference, name: item.name }), {
      confirmLabel: t("officeReservations.cancelAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure) {
      await act(() => cancelReservation(item.id), t("officeReservations.cancelled"));
    }
  }

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.reservations")}</h1>
      </header>
      <Filters query={query} onQuery={typeQuery} onSearch={() => search()} placeholder={t("officeReservations.searchExample")}>
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={(wanted) => { setStatus(wanted); search(query, wanted); }}
          options={STATUSES.map((value) => [value, label("reservationStatus", value)])}
        />
      </Filters>
      {error && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty={list.items.length === 0 && t(status === "PENDING" && !query ? "officeReservations.noneWaiting" : "officeReservations.noneFound")}
      >
        <ul className="door-list">
          {list.items.map((item) => (
            <Reservation
              key={item.id}
              item={item}
              busy={busy}
              onConfirm={() => act(() => confirmReservation(item.id), t("officeReservations.confirmed", { reference: item.reference }))}
              onAdmit={() => setArriving(item)}
              onCancel={() => askToCancel(item)}
            />
          ))}
        </ul>
        <Pager list={list} />
      </ListState>
      {arriving && (
        <Door
          item={arriving}
          busy={busy}
          onClose={() => setArriving(null)}
          onAdmit={(people) => act(
            () => admitReservation(arriving.id, people, arriving.admitted),
            t("officeReservations.letInDone", { people }),
          )}
        />
      )}
    </div>
  );
}

function Reservation({ item, busy, onConfirm, onAdmit, onCancel }) {
  const { t, money, formatDay, formatMoment } = useLanguage();

  return (
    <li className="door-card glass">
      <div className="door-card-main">
        <h2>{item.reference}</h2>
        <Status of="reservationStatus" value={item.status} />
      </div>
      <dl className="door-facts">
        <div>
          <dt>{t("office.visitor")}</dt>
          <dd>{item.name}</dd>
          {item.phone && <dd><a href={`tel:${item.phone}`}>{item.phone}</a></dd>}
        </div>
        <div>
          <dt>{t("office.night")}</dt>
          <dd>{item.eventName || "—"}</dd>
          <dd>{formatDay(item.eventDate)}</dd>
        </div>
        <div>
          <dt>{t("office.tickets")}</dt>
          <dd className="door-count">{`${item.quantity} x ${ticketTypeName(item.ticketType, t)}`}</dd>
          <dd>{money(item.total)}</dd>
        </div>
      </dl>
      {item.status === "PENDING" && <p className="door-note">{t("officeReservations.heldUntil", { date: formatMoment(item.expiresAt) })}</p>}
      {item.admitted > 0 && <p className="door-note door-count">{t("officeReservations.inside", { admitted: item.admitted, quantity: item.quantity })}</p>}
      <div className="door-actions">
        {["PENDING", "EXPIRED"].includes(item.status) && (
          <button className="button button-large" type="button" disabled={busy} onClick={onConfirm}>{t("office.confirm")}</button>
        )}
        {item.status === "VALID" && (
          <button className="button button-main button-large" type="button" disabled={busy} onClick={onAdmit}>{t("officeReservations.admit")}</button>
        )}
        {["PENDING", "VALID"].includes(item.status) && item.admitted === 0 && (
          <button className="text-link" type="button" disabled={busy} onClick={onCancel}>{t("office.cancel")}</button>
        )}
      </div>
    </li>
  );
}

/** How many people of the group come in now. */
function Door({ item, busy, onClose, onAdmit }) {
  const { t, formatDay } = useLanguage();
  const left = item.quantity - item.admitted;
  const [people, setPeople] = useState(left);

  return (
    <Dialog title={item.reference} onClose={onClose}>
      <p className="dialog-lead">
        {item.name}
        <br />
        {item.eventName}, {formatDay(item.eventDate)}
        <br />
        <span className="door-count">{t("officeReservations.inside", { admitted: item.admitted, quantity: item.quantity })}</span>
      </p>
      <div className="form door-form">
        <Field id="people" as="select" label={t("officeReservations.people")} value={people} onChange={(event) => setPeople(Number(event.target.value))}>
          {Array.from({ length: left }, (_, index) => <option key={index} value={index + 1}>{index + 1}</option>)}
        </Field>
        <button className="button button-main button-large button-wide" type="button" disabled={busy} onClick={() => onAdmit(people)}>
          {t("officeReservations.letIn")}
        </button>
      </div>
    </Dialog>
  );
}
