import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { cancelTicket, createTicket, getTicketStats, listTickets, updateTicket } from "../../services/ticketService.js";
import { listEvents } from "../../services/eventService.js";
import { getErrorMessage } from "../../services/api.js";
import PageStats from "../../components/PageStats.jsx";
import Pager from "../../components/Pager.jsx";
import { money } from "../../utils/money.js";
import { TICKET_TYPES, ticketTypeId, ticketTypeLabel } from "../../utils/ticketTypes.js";
import { usePagedList } from "../../utils/usePagedList.js";

const emptyTicket = {
  eventId: "",
  customerName: "",
  customerEmail: "",
  ticketType: "STANDARD",
  price: "",
  status: "VALID",
};

function eventName(events, eventId) {
  return events.find((event) => event.id === eventId)?.name || eventId;
}

export default function Tickets() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const list = usePagedList(listTickets, "Could not load tickets");
  const { items: tickets, loading } = list;
  const [stats, setStats] = useState({ total: 0, valid: 0, used: 0, revenue: 0 });
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { register, handleSubmit, reset } = useForm({ defaultValues: emptyTicket });

  async function refreshFigures() {
    try {
      const [figures, eventData] = await Promise.all([getTicketStats(), listEvents()]);
      setStats(figures);
      setEvents(eventData);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load the events and figures"));
    }
  }

  function search(text = query) {
    list.load({ q: text.trim() || undefined, status: status || undefined, eventId: eventId || undefined });
  }

  async function refresh() {
    await Promise.all([list.reload(), refreshFigures()]);
  }

  useEffect(() => {
    const incoming = searchParams.get("q") || "";
    setQuery(incoming);
    search(incoming);
    refreshFigures();
  }, [searchParams]);

  async function onSubmit(values) {
    const payload = {
      ...values,
      price: Number(values.price),
    };
    try {
      if (editing === "new") {
        await createTicket(payload);
        toast.success("Ticket added successfully.");
      } else {
        await updateTicket(editing.id, payload);
        toast.success("Ticket updated successfully.");
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save ticket"));
    }
  }

  async function onCancel(ticket) {
    const confirmed = await toast.confirm(`Cancel the ticket for ${ticket.customerName}?`, { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await cancelTicket(ticket.id);
      toast.success("Ticket cancelled successfully.");
      setEditing(null);
      setSelected(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not cancel ticket"));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Tickets</h1>
          <p className="subtitle">Issue tickets and keep them inside each event’s capacity.</p>
        </div>
        <button className="btn" type="button" onClick={() => { setEditing("new"); reset(emptyTicket); }}>
          New ticket
        </button>
      </div>
      <PageStats cards={[
        { label: "Total tickets", value: stats.total, icon: "tickets", tone: "slate", hint: "Issued across all events" },
        { label: "Valid", value: stats.valid, icon: "tickets", tone: "green", hint: "Still usable at the door" },
        { label: "Used", value: stats.used, icon: "tickets", tone: "blue", hint: "Already scanned or marked used" },
        {
          label: "Ticket revenue",
          value: money(stats.revenue),
          icon: "revenue",
          tone: "purple",
          hint: "Valid and used tickets",
        },
      ]} />
      <div className="toolbar">
        <input placeholder="Search customer, email, reference, event" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="VALID">VALID</option>
          <option value="USED">USED</option>
          <option value="CANCELLED">CANCELLED</option>
          <option value="PENDING">PENDING</option>
          <option value="EXPIRED">EXPIRED</option>
        </select>
        <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">All events</option>
          {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
        </select>
        <button className="btn secondary" type="button" onClick={() => search()}>Filter</button>
      </div>
      {loading ? <Loading /> : tickets.length === 0 ? (
        <div className="empty">{stats.total === 0 ? "No tickets yet. Create an event, then issue a ticket." : "No tickets match this search."}</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Event</th>
                <th>Customer</th>
                <th>Type</th>
                <th>Price</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {tickets.map((ticket) => (
                <tr key={ticket.id}>
                  <td>{eventName(events, ticket.eventId)}</td>
                  <td>
                    <div>{ticket.customerName}</div>
                    <div className="subtitle">{ticket.customerEmail || ticket.customerPhone}</div>
                  </td>
                  <td>{ticket.quantity > 1 ? `${ticket.quantity} x ${ticketTypeLabel(ticket.ticketType)}` : ticketTypeLabel(ticket.ticketType)}</td>
                  <td>{money(ticket.price)}</td>
                  <td><StatusBadge value={ticket.status} /></td>
                  {ticket.reference ? (
                    <td className="row-actions">
                      <Link className="btn ghost" to={`/reservations?q=${ticket.reference}`}>{ticket.reference}</Link>
                    </td>
                  ) : <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => setSelected(ticket)}>View</button>
                    <button className="btn secondary" type="button" onClick={() => { setEditing(ticket); reset({ ...ticket, ticketType: ticketTypeId(ticket.ticketType) }); }}>Edit</button>
                    {ticket.status !== "CANCELLED" && (
                      <button className="btn danger" type="button" onClick={() => onCancel(ticket)}>Cancel</button>
                    )}
                  </td>}
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && <Pager list={list} />}
      {selected && (
        <Modal title={`Ticket · ${selected.customerName}`} onClose={() => setSelected(null)}>
          <p>{eventName(events, selected.eventId)}</p>
          <p className="subtitle">{selected.customerEmail} · {ticketTypeLabel(selected.ticketType)} · {money(selected.price)}</p>
          <StatusBadge value={selected.status} />
        </Modal>
      )}
      {editing && (
        <Modal title={editing === "new" ? "Issue ticket" : "Edit ticket"} onClose={() => setEditing(null)}>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field">
              <label>Event</label>
              <select {...register("eventId", { required: true })}>
                <option value="">Select event</option>
                {events.map((event) => (
                  <option key={event.id} value={event.id}>
                    {event.name} ({event.enrolled}/{event.capacity})
                  </option>
                ))}
              </select>
            </div>
            <div className="field">
              <label>Status</label>
              <select {...register("status")}>
                <option value="VALID">VALID</option>
                <option value="USED">USED</option>
                <option value="CANCELLED">CANCELLED</option>
              </select>
            </div>
            <div className="field"><label>Customer name</label><input {...register("customerName", { required: true })} /></div>
            <div className="field"><label>Customer email</label><input type="email" {...register("customerEmail", { required: true })} /></div>
            <div className="field">
              <label>Type</label>
              <select {...register("ticketType", { required: true })}>
                {TICKET_TYPES.map((type) => <option key={type.id} value={type.id}>{type.label}</option>)}
              </select>
            </div>
            <div className="field"><label>Price (DH)</label><input type="number" min="0" step="0.01" {...register("price", { required: true })} /></div>
            <div className="full row-actions">
              <button className="btn" type="submit">Save ticket</button>
              {editing !== "new" && editing.status !== "CANCELLED" && (
                <button className="btn danger" type="button" onClick={() => onCancel(editing)}>Cancel ticket</button>
              )}
            </div>
          </form>
        </Modal>
      )}
    </div>
  );
}
