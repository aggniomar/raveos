import { useEffect, useState } from "react";
import { Link, useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import { Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import Figures from "../../components/office/Figures.jsx";
import Filters, { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Pager from "../../components/office/Pager.jsx";
import Status from "../../components/office/Status.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { listEvents } from "../../services/eventService.js";
import { cancelTicket, createTicket, getTicketStats, listTickets, updateTicket } from "../../services/ticketService.js";
import { EMAIL } from "../../utils/patterns.js";
import { TICKET_TYPES, ticketTypeId, ticketTypeName } from "../../utils/ticketTypes.js";
import { useAction } from "../../utils/useAction.js";
import { usePagedList } from "../../utils/usePagedList.js";

const STATUSES = ["VALID", "USED", "CANCELLED", "PENDING", "EXPIRED"];
const NEW_TICKET = { eventId: "", customerName: "", customerEmail: "", ticketType: "STANDARD", price: "", status: "VALID" };

export default function Tickets() {
  const { t, label, money } = useLanguage();
  const toast = useToast();
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const list = usePagedList(listTickets);
  const [figures, setFigures] = useState(null);
  const [events, setEvents] = useState([]);
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState("");
  const [eventId, setEventId] = useState("");
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { run, busy, error, clear } = useAction();

  const nightOf = (ticket) => events.find((event) => event.id === ticket.eventId)?.name || "—";

  function search(filters = {}) {
    const wanted = { query, status, eventId, ...filters };
    clear();
    list.load({ q: wanted.query.trim() || undefined, status: wanted.status || undefined, eventId: wanted.eventId || undefined });
  }

  async function loadFigures() {
    // The list does not need them: without an answer, the figures stay empty.
    const [stats, nights] = await Promise.allSettled([getTicketStats(), listEvents()]);
    setFigures(stats.value ?? null);
    setEvents(nights.value ?? []);
  }

  useEffect(() => {
    setQuery(incoming);
    search({ query: incoming });
    loadFigures();
  }, [incoming]);

  async function refresh() {
    await Promise.all([list.reload(), loadFigures()]);
  }

  function open(setter, value) {
    clear();
    setter(value);
  }

  async function save(values) {
    const ticket = { ...values, price: Number(values.price) };
    const isNew = editing === "new";
    const saved = await run(
      () => (isNew ? createTicket(ticket) : updateTicket(editing.id, ticket)),
      t(isNew ? "officeTickets.added" : "officeTickets.saved"),
      t("officeTickets.saveError"),
    );
    if (saved) {
      setEditing(null);
      await refresh();
    }
  }

  async function askToCancel(ticket) {
    const sure = await toast.confirm(t("officeTickets.cancelConfirm", { name: ticket.customerName }), {
      confirmLabel: t("officeTickets.cancelAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => cancelTicket(ticket.id), t("officeTickets.cancelled"), t("officeTickets.cancelError"))) {
      setEditing(null);
      await refresh();
    }
  }

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.tickets")}</h1>
        <button className="button button-main" type="button" onClick={() => open(setEditing, "new")}>{t("officeTickets.new")}</button>
      </header>
      <Figures items={[
        { label: t("officeTickets.total"), value: figures?.total ?? "—" },
        { label: t("officeTickets.valid"), value: figures?.valid ?? "—" },
        { label: t("officeTickets.used"), value: figures?.used ?? "—" },
        { label: t("officeTickets.revenue"), value: money(figures?.revenue), help: t("officeTickets.revenueHelp") },
      ]} />
      <Filters query={query} onQuery={setQuery} onSearch={() => search()} placeholder={t("officeTickets.searchExample")}>
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={(value) => { setStatus(value); search({ status: value }); }}
          options={STATUSES.map((value) => [value, label("ticketStatus", value)])}
        />
        <FilterSelect
          label={t("office.night")}
          all={t("office.allNights")}
          value={eventId}
          onChange={(value) => { setEventId(value); search({ eventId: value }); }}
          options={events.map((event) => [event.id, event.name])}
        />
      </Filters>
      {error && !editing && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty={list.items.length === 0 && t(figures?.total === 0 ? "officeTickets.none" : "officeTickets.noneFound")}
      >
        <table className="rows">
          <thead>
            <tr>
              <th>{t("office.customer")}</th>
              <th>{t("office.night")}</th>
              <th>{t("office.type")}</th>
              <th>{t("office.price")}</th>
              <th>{t("office.status")}</th>
              <th><span className="for-readers">{t("office.actions")}</span></th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((ticket) => (
              <tr key={ticket.id}>
                <td className="row-title">
                  <strong>{ticket.customerName}</strong>
                  <small>{ticket.customerEmail || ticket.customerPhone}</small>
                </td>
                <td className="row-long" data-label={t("office.night")}>{nightOf(ticket)}</td>
                <td data-label={t("office.type")}>
                  {ticket.quantity > 1 && `${ticket.quantity} x `}{ticketTypeName(ticket.ticketType, t)}
                </td>
                <td data-label={t("office.price")}>{money(ticket.price)}</td>
                <td data-label={t("office.status")}><Status of="ticketStatus" value={ticket.status} /></td>
                <td className="row-actions">
                  {ticket.reference ? (
                    <Link className="text-link" to={`/reservations?q=${ticket.reference}`}>{ticket.reference}</Link>
                  ) : (
                    <>
                      <button className="text-link" type="button" onClick={() => open(setSelected, ticket)}>{t("office.view")}</button>
                      <button className="text-link" type="button" onClick={() => open(setEditing, ticket)}>{t("office.edit")}</button>
                      {ticket.status !== "CANCELLED" && (
                        <button className="text-link" type="button" disabled={busy} onClick={() => askToCancel(ticket)}>{t("office.cancel")}</button>
                      )}
                    </>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager list={list} />
      </ListState>
      {selected && (
        <Dialog title={selected.customerName} onClose={() => setSelected(null)}>
          <dl className="facts">
            <div><dt>{t("office.night")}</dt><dd>{nightOf(selected)}</dd></div>
            <div><dt>{t("office.email")}</dt><dd>{selected.customerEmail || "—"}</dd></div>
            <div><dt>{t("office.type")}</dt><dd>{ticketTypeName(selected.ticketType, t)}</dd></div>
            <div><dt>{t("office.price")}</dt><dd>{money(selected.price)}</dd></div>
            <div><dt>{t("office.status")}</dt><dd>{label("ticketStatus", selected.status)}</dd></div>
          </dl>
        </Dialog>
      )}
      {editing && (
        <TicketForm
          ticket={editing}
          events={events}
          busy={busy}
          error={error}
          onSave={save}
          onCancelTicket={() => askToCancel(editing)}
          onClose={() => open(setEditing, null)}
        />
      )}
    </div>
  );
}

function TicketForm({ ticket, events, busy, error, onSave, onCancelTicket, onClose }) {
  const { t, label } = useLanguage();
  const isNew = ticket === "new";
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: isNew ? NEW_TICKET : { ...ticket, ticketType: ticketTypeId(ticket.ticketType) },
    // The nights can arrive after the form is open: the list then shows the night of the ticket.
    values: isNew || events.length === 0 ? undefined : { ...ticket, ticketType: ticketTypeId(ticket.ticketType) },
    resetOptions: { keepDirtyValues: true },
  });

  return (
    <Dialog title={t(isNew ? "officeTickets.new" : "officeTickets.edit")} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit(onSave)}>
        <Field
          id="ticket-night"
          as="select"
          label={t("office.night")}
          error={errors.eventId && t("officeTickets.nightError")}
          {...register("eventId", { required: true })}
        >
          <option value="">{t("office.chooseNight")}</option>
          {events.map((event) => (
            <option key={event.id} value={event.id}>{`${event.name} (${event.enrolled}/${event.capacity})`}</option>
          ))}
        </Field>
        <Field
          id="ticket-name"
          label={t("officeTickets.customerName")}
          maxLength={80}
          error={errors.customerName && t("office.nameError")}
          {...register("customerName", { required: true, minLength: 2 })}
        />
        <Field
          id="ticket-email"
          type="email"
          label={t("officeTickets.customerEmail")}
          error={errors.customerEmail && t("office.emailError")}
          {...register("customerEmail", { required: true, pattern: EMAIL })}
        />
        <div className="form-row">
          <Field id="ticket-type" as="select" label={t("office.type")} {...register("ticketType")}>
            {TICKET_TYPES.map((type) => <option key={type.id} value={type.id}>{t(type.text)}</option>)}
          </Field>
          <Field
            id="ticket-price"
            type="number"
            min="0"
            step="0.01"
            label={t("office.priceDh")}
            error={errors.price && t("office.priceError")}
            {...register("price", { required: true, min: 0 })}
          />
        </div>
        <Field id="ticket-status" as="select" label={t("office.status")} {...register("status")}>
          {["VALID", "USED", "CANCELLED"].map((value) => <option key={value} value={value}>{label("ticketStatus", value)}</option>)}
        </Field>
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={busy}>{t("officeTickets.save")}</button>
          {!isNew && ticket.status !== "CANCELLED" && (
            <button className="button" type="button" disabled={busy} onClick={onCancelTicket}>{t("officeTickets.cancelAction")}</button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
