import { useEffect, useState } from "react";
import { Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Status from "../../components/office/Status.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { approveArtistApplication, declineArtistApplication, listArtistApplications } from "../../services/artistApplicationService.js";
import { artistPhoto } from "../../utils/photos.js";
import { useAction } from "../../utils/useAction.js";
import { useLoaded } from "../../utils/useLoaded.js";

export default function ArtistApplications() {
  const { t, label, money, formatMoment } = useLanguage();
  const [status, setStatus] = useState("PENDING");
  const [selected, setSelected] = useState(null);
  const { run, busy, error, clear } = useAction();
  const { data, loading, error: loadError, load, reload } = useLoaded(listArtistApplications);

  function search(wanted) {
    clear();
    setStatus(wanted);
    load(wanted || undefined);
  }

  function read(application) {
    clear();
    setSelected(application);
  }

  useEffect(() => {
    search("PENDING");
  }, []);

  async function decide(approve, message) {
    const saved = await run(
      () => (approve ? approveArtistApplication : declineArtistApplication)(selected.id, message),
      t(approve ? "officeApplications.accepted" : "officeApplications.declined"),
      t(approve ? "officeApplications.acceptError" : "officeApplications.declineError"),
    );
    if (saved) {
      setSelected(null);
      await reload();
    }
  }

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.applications")}</h1>
        <button className="button" type="button" onClick={reload}>{t("officeApplications.refresh")}</button>
      </header>
      <div className="filters">
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={search}
          options={["PENDING", "APPROVED", "DECLINED"].map((value) => [value, label("applicationStatus", value)])}
        />
      </div>
      {error && !selected && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={loading}
        error={loadError}
        onRetry={reload}
        empty={data?.length === 0 && t(status === "PENDING" ? "officeApplications.noneWaiting" : "officeApplications.none")}
      >
        <ul className="people-list">
          {data?.map((application) => (
            <li key={application.id} className="person-row glass">
              <img src={artistPhoto(application)} alt="" loading="lazy" />
              <div>
                <h2>{application.stageName}</h2>
                <p>{application.userName}, {application.genre}, {money(application.bookingPrice)}</p>
                <small>{t("officeApplications.sentOn", { date: formatMoment(application.createdAt) })}</small>
              </div>
              <Status of="applicationStatus" value={application.status} />
              <button className="button" type="button" onClick={() => read(application)}>{t("officeApplications.read")}</button>
            </li>
          ))}
        </ul>
      </ListState>
      {selected && (
        <ApplicationDialog
          application={selected}
          busy={busy}
          error={error}
          onDecide={decide}
          onClose={() => read(null)}
        />
      )}
    </div>
  );
}

function ApplicationDialog({ application, busy, error, onDecide, onClose }) {
  const { t, money } = useLanguage();
  const [message, setMessage] = useState("");

  return (
    <Dialog title={application.stageName} onClose={onClose}>
      {application.imageUrl && (
        <img className="photo-full" src={application.imageUrl} alt={t("officeApplications.portrait", { name: application.stageName })} />
      )}
      <p className="dialog-lead">{application.description}</p>
      <dl className="facts">
        <div><dt>{t("officeApplications.person")}</dt><dd>{application.userName}</dd></div>
        <div><dt>{t("office.email")}</dt><dd>{application.userEmail || "—"}</dd></div>
        <div><dt>{t("officeArtists.genre")}</dt><dd>{application.genre}</dd></div>
        <div><dt>{t("office.phone")}</dt><dd>{application.phone || "—"}</dd></div>
        <div><dt>{t("officeApplications.startingPrice")}</dt><dd>{money(application.bookingPrice)}</dd></div>
        <div><dt>{t("officeApplications.rules")}</dt><dd>{application.acceptedRules ? t("officeApplications.yes") : t("officeApplications.no")}</dd></div>
      </dl>
      {application.status === "PENDING" ? (
        <div className="form form-after">
          <Field
            id="application-message"
            as="textarea"
            label={t("officeApplications.message")}
            help={t("officeApplications.messageHelp")}
            maxLength={500}
            value={message}
            onChange={(event) => setMessage(event.target.value)}
          />
          {error && <p className="form-message" role="alert">{error}</p>}
          <div className="actions">
            <button className="button button-main" type="button" disabled={busy} onClick={() => onDecide(true, message)}>{t("officeApplications.accept")}</button>
            <button className="button" type="button" disabled={busy} onClick={() => onDecide(false, message)}>{t("officeApplications.decline")}</button>
          </div>
        </div>
      ) : (
        <div className="form-after">
          <p>{t("officeApplications.decidedBy", { name: application.decidedBy || t("officeApplications.team") })}</p>
          {application.managerMessage && <p>{application.managerMessage}</p>}
        </div>
      )}
    </Dialog>
  );
}
