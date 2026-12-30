import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import Dialog from "../../components/office/Dialog.jsx";
import Figures from "../../components/office/Figures.jsx";
import Filters, { FilterSelect } from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Status from "../../components/office/Status.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { createEquipment, deleteEquipment, listEquipment, updateEquipment } from "../../services/equipmentService.js";
import { useAction } from "../../utils/useAction.js";
import { useLoaded } from "../../utils/useLoaded.js";
import EquipmentForm, { EQUIPMENT_STATUSES } from "./EquipmentForm.jsx";

/** The equipment that matches the search, and all of it for the figures. */
function loadEquipment(q, status) {
  return Promise.all([listEquipment({ q: q || undefined, status: status || undefined }), listEquipment()]);
}

export default function Equipment() {
  const { role } = useAuth();
  const { t, label } = useLanguage();
  const toast = useToast();
  const canManage = role === "ADMIN" || role === "MANAGER";
  const [searchParams] = useSearchParams();
  const incoming = searchParams.get("q") || "";
  const { data, loading, error: loadError, load, reload } = useLoaded(loadEquipment);
  const [query, setQuery] = useState(incoming);
  const [status, setStatus] = useState("");
  const [editing, setEditing] = useState(null);
  const [photoOf, setPhotoOf] = useState(null);
  const { run, busy, error, clear } = useAction();
  const [items, all] = data || [[], []];

  function search(text = query, wanted = status) {
    clear();
    load(text.trim(), wanted);
  }

  useEffect(() => {
    setQuery(incoming);
    search(incoming);
  }, [incoming]);

  function edit(item) {
    clear();
    setEditing(item);
  }

  async function save(item) {
    const isNew = editing === "new";
    const saved = await run(
      () => (isNew ? createEquipment(item) : updateEquipment(editing.id, item)),
      t(isNew ? "officeEquipment.added" : "officeEquipment.saved"),
      t("officeEquipment.saveError"),
    );
    if (saved) {
      setEditing(null);
      await reload();
    }
  }

  async function remove(item) {
    const sure = await toast.confirm(t("officeEquipment.deleteConfirm", { name: item.name }), {
      confirmLabel: t("officeEquipment.deleteAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => deleteEquipment(item.id), t("officeEquipment.deleted"), t("officeEquipment.deleteError"))) {
      setEditing(null);
      await reload();
    }
  }

  const units = (name) => all.reduce((total, item) => total + Number(item[name] || 0), 0);
  const owned = units("quantity");
  const available = units("availableQuantity");

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.equipment")}</h1>
        {canManage && <button className="button button-main" type="button" onClick={() => edit("new")}>{t("officeEquipment.new")}</button>}
      </header>
      <Figures items={[
        { label: t("officeEquipment.owned"), value: data ? owned : "—", help: t("officeEquipment.ownedHelp") },
        { label: t("officeEquipment.available"), value: data ? available : "—" },
        { label: t("officeEquipment.reserved"), value: data ? Math.max(0, owned - available) : "—" },
        { label: t("officeEquipment.kinds"), value: data ? all.length : "—" },
      ]} />
      <Filters query={query} onQuery={setQuery} onSearch={() => search()} placeholder={t("officeEquipment.searchExample")}>
        <FilterSelect
          label={t("office.status")}
          all={t("office.allStatuses")}
          value={status}
          onChange={(wanted) => { setStatus(wanted); search(query, wanted); }}
          options={EQUIPMENT_STATUSES.map((value) => [value, label("equipmentStatus", value)])}
        />
      </Filters>
      {error && !editing && <p className="form-message" role="alert">{error}</p>}
      <ListState loading={loading} error={loadError} onRetry={reload} empty={items.length === 0 && t("officeEquipment.none")}>
        <ul className="gear-list">
          {items.map((item) => (
            <EquipmentCard key={item.id} item={item} onPhoto={() => setPhotoOf(item)}>
              {canManage && (
                <div className="row-actions">
                  <button className="text-link" type="button" onClick={() => edit(item)}>{t("office.edit")}</button>
                  <button className="text-link" type="button" disabled={busy} onClick={() => remove(item)}>{t("office.delete")}</button>
                </div>
              )}
            </EquipmentCard>
          ))}
        </ul>
      </ListState>
      {photoOf && (
        <Dialog title={photoOf.name} onClose={() => setPhotoOf(null)}>
          <img className="photo-full" src={photoOf.imageUrl} alt={photoOf.name} />
        </Dialog>
      )}
      {editing && (
        <EquipmentForm
          item={editing}
          busy={busy}
          error={error}
          onSave={save}
          onDelete={() => remove(editing)}
          onClose={() => edit(null)}
        />
      )}
    </div>
  );
}

function EquipmentCard({ item, onPhoto, children }) {
  const { t, label, formatDay } = useLanguage();
  const { quantity, availableQuantity: available } = item;
  const share = quantity ? Math.min(100, (available / quantity) * 100) : 0;
  // The server gives a local day and time without a zone: "2027-01-15T22:00:00".
  const moment = (text) => `${formatDay(text.slice(0, 10))}, ${text.slice(11, 16)}`;

  return (
    <li className="gear-card glass">
      {item.imageUrl && (
        <button className="gear-photo" type="button" aria-label={t("officeEquipment.seePhoto", { name: item.name })} onClick={onPhoto}>
          <img src={item.imageUrl} alt="" loading="lazy" />
        </button>
      )}
      <div className="gear-head">
        <h2>{item.name}</h2>
        <p>{label("equipmentCategory", item.category)}</p>
      </div>
      <Status of="equipmentStatus" value={item.status} strong={item.status === "MAINTENANCE"} />
      <div className="gear-stock">
        <p>{t("officeEquipment.left", { available, quantity })}</p>
        <div className="meter" aria-hidden="true"><span style={{ width: `${share}%` }} /></div>
        {item.occupancies?.length > 0 ? (
          <ul className="gear-nights">
            {item.occupancies.map((night) => (
              <li key={`${night.eventId}-${night.startsAt}`}>
                {t("officeEquipment.occupied", {
                  name: night.eventName, quantity: night.quantity, from: moment(night.startsAt), to: moment(night.endsAt),
                })}
              </li>
            ))}
          </ul>
        ) : <p className="gear-nights">{t("officeEquipment.free")}</p>}
      </div>
      {children}
    </li>
  );
}
