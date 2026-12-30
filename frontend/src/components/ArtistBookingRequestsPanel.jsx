import { useEffect, useState } from "react";
import Loading from "./Loading.jsx";
import Modal from "./Modal.jsx";
import Pager from "./Pager.jsx";
import StatusBadge from "./StatusBadge.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  confirmArtistBookingRequest,
  declineArtistBookingRequest,
  deleteArtistBookingRequest,
  listArtistBookingInbox,
  listArtistBookingRequests,
  updateArtistBookingReply,
} from "../services/artistBookingRequestService.js";
import { getErrorMessage } from "../services/api.js";
import { money } from "../utils/money.js";
import { usePagedList } from "../utils/usePagedList.js";

export default function ArtistBookingRequestsPanel({ mode = "staff" }) {
  const toast = useToast();
  const isArtist = mode === "artist";
  const list = usePagedList(
    isArtist ? listArtistBookingInbox : listArtistBookingRequests,
    "Could not load customer requests"
  );
  const { items: requests, loading } = list;
  const [decision, setDecision] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    list.load();
  }, [mode]);

  function openDecision(request, action) {
    setDecision({ request, action });
    setMessage(request.managerMessage || "");
  }

  async function submitDecision() {
    setSaving(true);
    try {
      if (decision.action === "confirm") {
        await confirmArtistBookingRequest(decision.request.id, message);
        toast.success("Request confirmed.");
      } else if (decision.action === "decline") {
        await declineArtistBookingRequest(decision.request.id, message);
        toast.success("Request declined.");
      } else if (decision.action === "reply") {
        await updateArtistBookingReply(decision.request.id, message);
        toast.success("Reply sent.");
      }
      setDecision(null);
      await list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not update the request"));
    } finally {
      setSaving(false);
    }
  }

  async function removeRequest(request) {
    const label = `${request.customerName} · ${request.eventType}`;
    const confirmed = await toast.confirm(`Delete the request from ${label}?`, { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await deleteArtistBookingRequest(request.id);
      toast.success("Request deleted.");
      await list.reload();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete the request"));
    }
  }

  return (
    <section className="customer-request-panel">
      <div className="card-head">
        <div>
          <h2>{isArtist ? "Requests for my services" : "Customer artist requests"}</h2>
          <p className="subtitle">
            {isArtist
              ? "Confirm, update, or remove booking requests customers sent for your listing."
              : "Requests sent from the customer booking page."}
          </p>
        </div>
        <button className="btn secondary" type="button" onClick={list.reload}>Refresh</button>
      </div>
      {loading ? <Loading label="Loading customer requests..." /> : requests.length === 0 ? (
        <div className="empty">{isArtist ? "No customers have requested you yet." : "No customer artist requests yet."}</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Reference</th>
                <th>Customer</th>
                {!isArtist && <th>Artist</th>}
                <th>Event</th>
                <th>Date</th>
                <th>Location</th>
                <th>Price</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {requests.map((request) => (
                <tr key={request.id}>
                  <td>{request.reference || "—"}</td>
                  <td><strong>{request.customerName}</strong><br /><small>{request.contactEmail}</small></td>
                  {!isArtist && <td>{request.artistName}</td>}
                  <td>
                    {request.eventType}
                    <br />
                    <small>{request.expectedGuests ? `${request.expectedGuests} guests` : "Guest count not provided"}</small>
                  </td>
                  <td>{request.eventDate}</td>
                  <td>{request.location}</td>
                  <td>{money(request.quotedPrice)}</td>
                  <td><StatusBadge value={request.status} /></td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => openDecision(request, "view")}>View</button>
                    {request.status === "PENDING" && (
                      <>
                        <button className="btn" type="button" onClick={() => openDecision(request, "confirm")}>Confirm</button>
                        <button className="btn danger" type="button" onClick={() => openDecision(request, "decline")}>Decline</button>
                      </>
                    )}
                    {request.status !== "PENDING" && (
                      <button className="btn secondary" type="button" onClick={() => openDecision(request, "reply")}>
                        Update reply
                      </button>
                    )}
                    {(request.status !== "CONFIRMED" || !isArtist) && (
                      <button className="btn danger" type="button" onClick={() => removeRequest(request)}>Delete</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {!loading && <Pager list={list} />}

      {decision && (
        <Modal
          title={
            decision.action === "view"
              ? "Customer request"
              : decision.action === "reply"
                ? "Update planned booking reply"
                : `${decision.action === "confirm" ? "Confirm" : "Decline"} request`
          }
          onClose={() => setDecision(null)}
        >
          <dl className="request-details">
            {decision.request.reference && <div><dt>Reference</dt><dd>{decision.request.reference}</dd></div>}
            <div><dt>Customer</dt><dd>{decision.request.customerName} · {decision.request.contactEmail}</dd></div>
            <div><dt>Artist</dt><dd>{decision.request.artistName} · {money(decision.request.quotedPrice)}</dd></div>
            <div><dt>Event</dt><dd>{decision.request.eventType} · {decision.request.eventDate}</dd></div>
            <div><dt>Location</dt><dd>{decision.request.location}</dd></div>
            <div><dt>Description</dt><dd>{decision.request.description}</dd></div>
            {decision.request.managerMessage && <div><dt>Current reply</dt><dd>{decision.request.managerMessage}</dd></div>}
          </dl>
          {decision.action !== "view" && (
            <>
              <div className="field">
                <label>Message for the customer (optional)</label>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} maxLength={500} />
              </div>
              <button className={`btn ${decision.action === "decline" ? "danger" : ""}`} type="button" disabled={saving} onClick={submitDecision}>
                {saving
                  ? "Saving..."
                  : decision.action === "confirm"
                    ? "Confirm booking request"
                    : decision.action === "decline"
                      ? "Decline booking request"
                      : "Save reply"}
              </button>
            </>
          )}
        </Modal>
      )}
    </section>
  );
}
