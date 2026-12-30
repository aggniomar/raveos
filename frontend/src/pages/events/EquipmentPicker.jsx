import { useEffect } from "react";
import { Choice } from "../../components/Field.jsx";
import ListState from "../../components/office/ListState.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { listEquipment } from "../../services/equipmentService.js";
import { availableOn } from "../../utils/equipmentAvailability.js";
import { useLoaded } from "../../utils/useLoaded.js";

const CATEGORY_ORDER = ["Mixers", "DJ Equipment", "Speakers", "Microphones", "Cables", "Lighting"];

/** [[category, items]]: first the known categories, in the order of the stage, then the others by name. */
function byCategory(items) {
  const groups = new Map();
  for (const item of items) {
    groups.set(item.category, [...(groups.get(item.category) || []), item]);
  }
  const place = (category) => (CATEGORY_ORDER.includes(category) ? CATEGORY_ORDER.indexOf(category) : CATEGORY_ORDER.length);
  return [...groups].sort(([a], [b]) => place(a) - place(b) || a.localeCompare(b));
}

/** The equipment of one night: [{ equipmentId, quantity }]. "slot" is the time of the night, null while it has no date. */
export default function EquipmentPicker({ slot, eventId, value, onChange }) {
  const { t, label } = useLanguage();
  const { data, loading, error, load } = useLoaded(listEquipment);

  useEffect(() => {
    load();
  }, []);

  function setQuantity(equipmentId, quantity) {
    const others = value.filter((item) => item.equipmentId !== equipmentId);
    onChange(quantity > 0 ? [...others, { equipmentId, quantity }] : others);
  }

  return (
    <fieldset className="form-group">
      <legend>{t("officeEvents.equipment")}</legend>
      {!slot ? <p className="form-help">{t("officeEvents.equipmentDate")}</p> : (
        <ListState loading={loading} error={error} onRetry={load} empty={data?.length === 0 && t("officeEvents.equipmentNone")}>
          {byCategory(data || []).map(([category, items]) => (
            <section key={category}>
              <h3>{label("equipmentCategory", category)}</h3>
              {items.map((item) => {
                const quantity = value.find((chosen) => chosen.equipmentId === item.id)?.quantity || 0;
                const available = availableOn(item, slot, eventId);
                const inRepair = item.status === "MAINTENANCE";
                return (
                  <div className="gear-pick" key={item.id}>
                    <Choice
                      id={`gear-${item.id}`}
                      checked={quantity > 0}
                      disabled={quantity === 0 && available === 0}
                      onChange={(event) => setQuantity(item.id, event.target.checked ? 1 : 0)}
                    >
                      {item.name}
                      <small>{inRepair ? t("officeEvents.inRepair") : t("officeEvents.free", { available })}</small>
                    </Choice>
                    {quantity > 0 && (
                      <div className="form-field">
                        <select
                          aria-label={t("officeEvents.quantityOf", { name: item.name })}
                          value={quantity}
                          onChange={(event) => setQuantity(item.id, Number(event.target.value))}
                        >
                          {Array.from({ length: Math.max(available, quantity) }, (_, index) => (
                            <option key={index} value={index + 1}>{index + 1}</option>
                          ))}
                        </select>
                      </div>
                    )}
                  </div>
                );
              })}
            </section>
          ))}
        </ListState>
      )}
    </fieldset>
  );
}
