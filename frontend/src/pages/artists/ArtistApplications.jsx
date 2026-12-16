import { useEffect, useState } from "react";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import Modal from "../../components/Modal.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import {
  approveArtistApplication,
  declineArtistApplication,
  listArtistApplications,
} from "../../services/artistApplicationService.js";
import { getErrorMessage } from "../../services/api.js";

function formatMoney(value) {
  return `€${Number(value || 0).toLocaleString()}`;
}

export default function ArtistApplications() {
  const toast = useToast();
  const [applications, setApplications] = useState([]);
  const [status, setStatus] = useState("PENDING");
  const [loading, setLoading] = useState(true);
  const [selected, setSelected] = useState(null);
  const [message, setMessage] = useState("");
  const [saving, setSaving] = useState(false);

  async function refresh(nextStatus = status) {
    setLoading(true);
    try {
      setApplications(await listArtistApplications(nextStatus || undefined));
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load artist applications"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh("PENDING");
  }, []);

  async function decide(approve) {
    if (!selected) {
      return;
    }
    setSaving(true);
    try {
      if (approve) {
        await approveArtistApplication(selected.id, message);
        toast.success("Artist application approved.");
      } else {
        await declineArtistApplication(selected.id, message);
        toast.success("Artist application declined.");
      }
      setSelected(null);
      setMessage("");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, approve ? "Could not approve application" : "Could not decline application"));
    } finally {
      setSaving(false);
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Artist applications</h1>
          <p className="subtitle">
            Review users who want to become artists. Approval creates their roster profile as AVAILABLE.
          </p>
        </div>
        <button className="btn secondary" type="button" onClick={() => refresh()}>Refresh</button>
      </div>

      <div className="toolbar">
        <select
          value={status}
          onChange={(event) => {
            const next = event.target.value;
            setStatus(next);
            refresh(next);
          }}
        >
          <option value="PENDING">Pending</option>
          <option value="APPROVED">Approved</option>
          <option value="DECLINED">Declined</option>
          <option value="">All</option>
        </select>
      </div>

      {loading ? <Loading /> : applications.length === 0 ? (
        <div className="empty">No artist applications in this filter.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Applicant</th>
                <th>Stage name</th>
                <th>Genre</th>
                <th>Price</th>
                <th>Requested</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {applications.map((application) => (
                <tr key={application.id}>
                  <td>
                    <strong>{application.userName}</strong>
                    <div className="subtitle">{application.userEmail}</div>
                  </td>
                  <td>{application.stageName}</td>
                  <td>{application.genre}</td>
                  <td>{formatMoney(application.bookingPrice)}</td>
                  <td>{application.createdAt ? new Date(application.createdAt).toLocaleString() : "—"}</td>
                  <td><StatusBadge value={application.status} /></td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => { setSelected(application); setMessage(""); }}>
                      Review
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selected && (
        <Modal title={`Application · ${selected.stageName}`} onClose={() => setSelected(null)}>
          <dl className="request-details">
            <div>
              <dt>Applicant</dt>
              <dd>{selected.userName} · {selected.userEmail}</dd>
            </div>
            <div>
              <dt>Genre</dt>
              <dd>{selected.genre}</dd>
            </div>
            <div>
              <dt>Phone</dt>
              <dd>{selected.phone || "—"}</dd>
            </div>
            <div>
              <dt>Starting price</dt>
              <dd>{formatMoney(selected.bookingPrice)}</dd>
            </div>
            <div>
              <dt>Rules accepted</dt>
              <dd>{selected.acceptedRules ? "Yes" : "No"}</dd>
            </div>
            <div>
              <dt>Description</dt>
              <dd>{selected.description}</dd>
            </div>
            {selected.imageUrl && (
              <div>
                <dt>Portrait</dt>
                <dd><img src={selected.imageUrl} alt={selected.stageName} style={{ maxWidth: "100%", borderRadius: 12 }} /></dd>
              </div>
            )}
          </dl>

          {selected.status === "PENDING" ? (
            <>
              <div className="field" style={{ marginTop: 16 }}>
                <label>Message to the applicant (optional)</label>
                <textarea value={message} onChange={(event) => setMessage(event.target.value)} placeholder="Welcome note or reason for decline..." />
              </div>
              <div className="row-actions" style={{ marginTop: 16 }}>
                <button className="btn" type="button" disabled={saving} onClick={() => decide(true)}>
                  {saving ? "Saving..." : "Approve as artist"}
                </button>
                <button className="btn danger" type="button" disabled={saving} onClick={() => decide(false)}>
                  Decline
                </button>
              </div>
            </>
          ) : (
            <p className="subtitle" style={{ marginTop: 16 }}>
              Decided by {selected.decidedBy || "staff"}
              {selected.managerMessage ? ` — ${selected.managerMessage}` : ""}
            </p>
          )}
        </Modal>
      )}
    </div>
  );
}
