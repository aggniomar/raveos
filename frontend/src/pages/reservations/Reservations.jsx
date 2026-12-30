import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Loading from "../../components/Loading.jsx";
import Modal from "../../components/Modal.jsx";
import Pager from "../../components/Pager.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { getErrorMessage } from "../../services/api.js";
import {
  admitReservation,
  cancelReservation,
  confirmReservation,
  listReservations,
} from "../../services/reservationService.js";
import { formatDay, formatMoment } from "../../utils/clubTime.js";
import { money } from "../../utils/money.js";
import { ticketTypeLabel } from "../../utils/ticketTypes.js";
import { usePagedList } from "../../utils/usePagedList.js";

const STATUSES = ["PENDING", "VALID", "USED", "EXPIRED", "CANCELLED"];

export default function Reservations() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const list = usePagedList(listReservations, "Could not load the reservations");
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState(incoming ? "" : "PENDING");
  const [arriving, setArriving] = useState(null);
  const [people, setPeople] = useState(1);
  const [busy, setBusy] = useState(false);

  function search(text = query, wanted = status) {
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
    if (busy) {
      return;
    }
    setBusy(true);
    try {
      await action();
      toast.success(done);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not change the reservation"));
    } finally {
      // After a refusal too: someone else has probably changed it.
      setArriving(null);
      await list.reload();
      setBusy(false);
    }
  }

  async function onCancel(item) {
    const confirmed = await toast.confirm(`Cancel reservation ${item.reference} for ${item.name}?`, {
      danger: true,
      confirmLabel: "Cancel the reservation",
      cancelLabel: "Keep it",
    });
    if (confirmed) {
      await act(() => cancelReservation(item.id), "Reservation cancelled.");
    }
  }

  function openDoor(item) {
    setPeople(item.quantity - item.admitted);
    setArriving(item);
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Reservations</h1>
          <p className="subtitle">Confirm what visitors reserved, then let them in at the door.</p>
        </div>
      </div>
      <form className="toolbar" onSubmit={(event) => { event.preventDefault(); search(); }}>
        <input
          aria-label="Search"
          placeholder="Reference, name or phone"
          value={query}
          onChange={(event) => typeQuery(event.target.value)}
        />
        <select
          aria-label="Status"
          value={status}
          onChange={(event) => { setStatus(event.target.value); search(query, event.target.value); }}
        >
          <option value="">All statuses</option>
          {STATUSES.map((value) => <option key={value} value={value}>{value}</option>)}
        </select>
        <button className="btn secondary" type="submit">Search</button>
      </form>
      {list.loading ? <Loading /> : list.items.length === 0 ? (
        <div className="empty">{status === "PENDING" && !query ? "No reservation is waiting." : "No reservations match this search."}</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Event</th>
                <th>Visitor</th>
                <th>Tickets</th>
                <th>Total</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {list.items.map((item) => (
                <tr key={item.id}>
                  <td><strong>{item.reference}</strong></td>
                  <td>
                    <div>{item.eventName}</div>
                    <div className="subtitle">{formatDay(item.eventDate)}</div>
                  </td>
                  <td>
                    <div>{item.name}</div>
                    {item.phone && <a className="subtitle" href={`tel:${item.phone}`}>{item.phone}</a>}
                  </td>
                  <td>{`${item.quantity} x ${ticketTypeLabel(item.ticketType)}`}</td>
                  <td>{money(item.total)}</td>
                  <td>
                    <StatusBadge value={item.status} />
                    {item.status === "PENDING" && <div className="subtitle">Held until {formatMoment(item.expiresAt)}</div>}
                    {item.admitted > 0 && <div className="subtitle">{`${item.admitted} of ${item.quantity} inside`}</div>}
                  </td>
                  <td className="row-actions">
                    {["PENDING", "EXPIRED"].includes(item.status) && (
                      <button className="btn" type="button" disabled={busy} onClick={() => act(() => confirmReservation(item.id), "Reservation confirmed.")}>Confirm</button>
                    )}
                    {item.status === "VALID" && (
                      <button className="btn" type="button" disabled={busy} onClick={() => openDoor(item)}>Admit</button>
                    )}
                    {["PENDING", "VALID"].includes(item.status) && item.admitted === 0 && (
                      <button className="btn danger" type="button" disabled={busy} onClick={() => onCancel(item)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!list.loading && <Pager list={list} />}
      {arriving && (
        <Modal title={`${arriving.reference} · ${arriving.name}`} onClose={() => setArriving(null)}>
          <p>{arriving.eventName}, {formatDay(arriving.eventDate)}</p>
          <p>{`${arriving.admitted} of ${arriving.quantity} inside`}</p>
          <div className="field">
            <label htmlFor="people">People coming in now</label>
            <select id="people" value={people} onChange={(event) => setPeople(Number(event.target.value))}>
              {Array.from({ length: arriving.quantity - arriving.admitted }, (_, index) => (
                <option key={index} value={index + 1}>{index + 1}</option>
              ))}
            </select>
          </div>
          <div className="row-actions">
            <button
              className="btn"
              type="button"
              disabled={busy}
              onClick={() => act(() => admitReservation(arriving.id, people, arriving.admitted), `${people} let in.`)}
            >
              Let in
            </button>
          </div>
        </Modal>
      )}
    </div>
  );
}
