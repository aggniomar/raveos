import { useEffect, useState } from "react";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import {
  confirmArtistBookingRequest,
  declineArtistBookingRequest,
  deleteArtistBookingRequest,
  updateArtistBookingReply,
} from "../../services/artistBookingRequestService.js";
import { useAction } from "../../utils/useAction.js";
import { usePagedList } from "../../utils/usePagedList.js";
import { Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import ListState from "../../components/office/ListState.jsx";
import Pager from "../../components/office/Pager.jsx";
import Status from "../../components/office/Status.jsx";

/** What can be done with a request, and what it says when it worked. "view" only reads. */
const ANSWERS = {
  confirm: { send: confirmArtistBookingRequest, title: "officeRequests.confirmTitle", action: "officeRequests.confirmAction", done: "officeRequests.confirmed" },
  decline: { send: declineArtistBookingRequest, title: "officeRequests.declineTitle", action: "officeRequests.declineAction", done: "officeRequests.declined" },
  reply: { send: updateArtistBookingReply, title: "officeRequests.replyTitle", action: "officeRequests.replyAction", done: "officeRequests.replied" },
};

/** What customers ask for on the page of the artists. An artist sees only their own requests. */
export default function ArtistRequests({ readPage, isArtist = false }) {
  const { t, money, formatDay } = useLanguage();
  const toast = useToast();
  const list = usePagedList(readPage);
  const [open, setOpen] = useState(null);
  const { run, busy, error, clear } = useAction();
  // The server answers "not found" to an artist who has no published profile.
  const noProfile = isArtist && list.error?.response?.status === 404;

  useEffect(() => {
    list.load();
  }, []);

  function show(request, answer) {
    clear();
    setOpen(request && { request, answer });
  }

  async function send(message) {
    const { request, answer } = open;
    if (await run(() => ANSWERS[answer].send(request.id, message), t(ANSWERS[answer].done), t("officeRequests.changeError"))) {
      setOpen(null);
      await list.reload();
    }
  }

  async function remove(request) {
    const sure = await toast.confirm(t("officeRequests.deleteConfirm", { name: request.customerName }), {
      confirmLabel: t("officeRequests.deleteAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => deleteArtistBookingRequest(request.id), t("officeRequests.deleted"), t("officeRequests.deleteError"))) {
      await list.reload();
    }
  }

  return (
    <>
      {error && !open && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={list.loading}
        error={noProfile ? null : list.error}
        onRetry={list.reload}
        empty={noProfile
          ? t("officeRequests.noProfile")
          : list.items.length === 0 && t(isArtist ? "officeRequests.noneForArtist" : "officeRequests.none")}
      >
        <table className="rows">
          <thead>
            <tr>
              <th>{t("office.customer")}</th>
              {!isArtist && <th>{t("office.artist")}</th>}
              <th>{t("officeRequests.event")}</th>
              <th>{t("office.date")}</th>
              <th>{t("office.price")}</th>
              <th>{t("office.status")}</th>
              <th><span className="for-readers">{t("office.actions")}</span></th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((request) => (
              <tr key={request.id}>
                <td className="row-title">
                  <strong>{request.customerName}</strong>
                  <small>{request.reference || "—"}</small>
                </td>
                {!isArtist && <td className="row-long" data-label={t("office.artist")}>{request.artistName}</td>}
                <td className="row-long" data-label={t("officeRequests.event")}>{request.eventType}</td>
                <td className="one-line" data-label={t("office.date")}>{formatDay(request.eventDate)}</td>
                <td className="one-line" data-label={t("office.price")}>{money(request.quotedPrice)}</td>
                <td data-label={t("office.status")}><Status of="requestStatus" value={request.status} /></td>
                <td className="row-actions">
                  <button className="text-link" type="button" onClick={() => show(request, "view")}>{t("office.view")}</button>
                  {request.status === "PENDING" ? (
                    <>
                      <button className="text-link" type="button" onClick={() => show(request, "confirm")}>{t("office.confirm")}</button>
                      <button className="text-link" type="button" onClick={() => show(request, "decline")}>{t("officeRequests.decline")}</button>
                    </>
                  ) : (
                    <button className="text-link" type="button" onClick={() => show(request, "reply")}>{t("officeRequests.reply")}</button>
                  )}
                  {(request.status !== "CONFIRMED" || !isArtist) && (
                    <button className="text-link" type="button" disabled={busy} onClick={() => remove(request)}>{t("office.delete")}</button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager list={list} />
      </ListState>
      {open && <RequestDialog {...open} busy={busy} error={error} onSend={send} onClose={() => show(null)} />}
    </>
  );
}

function RequestDialog({ request, answer, busy, error, onSend, onClose }) {
  const { t, money, formatDay } = useLanguage();
  const [message, setMessage] = useState(request.managerMessage || "");
  const facts = [
    ["office.customer", request.customerName],
    ["office.email", request.contactEmail],
    ["officeRequests.reference", request.reference],
    ["office.artist", request.artistName],
    ["office.price", money(request.quotedPrice)],
    ["officeRequests.event", request.eventType],
    ["office.date", formatDay(request.eventDate)],
    ["office.place", request.location],
    ["officeRequests.guests", request.expectedGuests],
    ["officeRequests.currentReply", request.managerMessage],
  ].filter(([, value]) => value);

  return (
    <Dialog title={t(answer === "view" ? "officeRequests.viewTitle" : ANSWERS[answer].title)} onClose={onClose}>
      <p className="dialog-lead">{request.description}</p>
      <dl className="facts">
        {facts.map(([name, value]) => <div key={name}><dt>{t(name)}</dt><dd>{value}</dd></div>)}
      </dl>
      {answer !== "view" && (
        <form className="form form-after" onSubmit={(event) => { event.preventDefault(); onSend(message); }}>
          <Field
            as="textarea"
            id="request-message"
            label={t("officeRequests.message")}
            maxLength={500}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          {error && <p className="form-message" role="alert">{error}</p>}
          <button className="button button-main" type="submit" disabled={busy}>{t(ANSWERS[answer].action)}</button>
        </form>
      )}
    </Dialog>
  );
}
