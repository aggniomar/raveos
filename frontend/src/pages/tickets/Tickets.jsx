import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { cancelTicket, createTicket, listTickets, updateTicket } from "../../services/ticketService.js";
import { listEvents } from "../../services/eventService.js";
import { getErrorMessage } from "../../services/api.js";
import PageStats, { countBy, money, sumBy } from "../../components/PageStats.jsx";

const emptyTicket = {
  eventId: "",
  customerName: "",
  customerEmail: "",
  ticketType: "Standard",
  price: 0,
  status: "VALID",
};

function eventName(events, eventId) {
  return events.find((event) => event.id === eventId)?.name || eventId;
}

export default function Tickets() {
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const [tickets, setTickets] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { register, handleSubmit, reset } = useForm({ defaultValues: emptyTicket });

  async function refresh(nextQuery) {
    const text = typeof nextQuery === "string" ? nextQuery : query;
    setLoading(true);
    try {
      const [ticketData, allTickets, eventData] = await Promise.all([
        listTickets({ status: status || undefined, eventId: eventId || undefined }),
        listTickets(),
        listEvents(),
      ]);
      const needle = text.trim().toLowerCase();
      const filtered = needle
        ? ticketData.filter((ticket) => {
          const event = eventData.find((item) => item.id === ticket.eventId);
          return [ticket.customerName, ticket.customerEmail, ticket.ticketType, event?.name, ticket.eventId]
            .some((value) => String(value || "").toLowerCase().includes(needle));
        })
        : ticketData;
      setTickets(filtered);
      setInventory(allTickets);
      setEvents(eventData);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load tickets"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const incoming = searchParams.get("q") || "";
    setQuery(incoming);
    refresh(incoming);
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
        { label: "Total tickets", value: inventory.length, icon: "tickets", tone: "slate", hint: "Issued across all events" },
        { label: "Valid", value: countBy(inventory, (ticket) => ticket.status === "VALID"), icon: "tickets", tone: "green", hint: "Still usable at the door" },
        { label: "Used", value: countBy(inventory, (ticket) => ticket.status === "USED"), icon: "tickets", tone: "blue", hint: "Already scanned or marked used" },
        {
          label: "Ticket revenue",
          value: money(sumBy(inventory, (ticket) => (
            ticket.status === "CANCELLED" ? 0 : ticket.price
          ))),
          icon: "revenue",
          tone: "purple",
          hint: "Valid and used tickets",
        },
      ]} />
      <div className="toolbar">
        <input placeholder="Search customer, email, event" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="VALID">VALID</option>
          <option value="USED">USED</option>
          <option value="CANCELLED">CANCELLED</option>
        </select>
        <select value={eventId} onChange={(e) => setEventId(e.target.value)}>
          <option value="">All events</option>
          {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
        </select>
        <button className="btn secondary" type="button" onClick={() => refresh()}>Filter</button>
      </div>
      {loading ? <Loading /> : tickets.length === 0 ? (
        <div className="empty">No tickets yet. Create an event, then issue a ticket.</div>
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
                    <div className="subtitle">{ticket.customerEmail}</div>
                  </td>
                  <td>{ticket.ticketType}</td>
                  <td>€{Number(ticket.price || 0).toLocaleString()}</td>
                  <td><StatusBadge value={ticket.status} /></td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => setSelected(ticket)}>View</button>
                    <button className="btn secondary" type="button" onClick={() => { setEditing(ticket); reset(ticket); }}>Edit</button>
                    {ticket.status !== "CANCELLED" && (
                      <button className="btn danger" type="button" onClick={() => onCancel(ticket)}>Cancel</button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && (
        <Modal title={`Ticket · ${selected.customerName}`} onClose={() => setSelected(null)}>
          <p>{eventName(events, selected.eventId)}</p>
          <p className="subtitle">{selected.customerEmail} · {selected.ticketType} · €{Number(selected.price || 0).toLocaleString()}</p>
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
                    {event.name} ({event.actualAttendance || 0}/{event.capacity})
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
                <option value="Standard">Standard</option>
                <option value="VIP">VIP</option>
                <option value="Early Bird">Early Bird</option>
              </select>
            </div>
            <div className="field"><label>Price</label><input type="number" min="0" step="0.01" {...register("price", { required: true })} /></div>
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
