import { useForm } from "react-hook-form";
import { Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import PhotosField from "../../components/office/PhotosField.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { endsNextDay, eventSlot } from "../../utils/clubTime.js";
import { typedPrice } from "../../utils/money.js";
import EquipmentPicker from "./EquipmentPicker.jsx";

export const EVENT_STATUSES = ["PLANNED", "CONFIRMED", "COMPLETED", "CANCELLED"];

const NEW_EVENT = {
  name: "", description: "", location: "", date: "", startTime: "20:00", endTime: "23:00", status: "PLANNED",
  capacity: 200, expectedAttendance: 0, actualAttendance: 0, theme: "", artistName: "", rules: "",
  imageUrls: [], earlyBirdPrice: "", standardPrice: "", vipPrice: "", equipment: [],
};

function valuesOf(event) {
  return event === "new" ? NEW_EVENT : {
    ...event,
    startTime: event.startTime?.slice(0, 5),
    endTime: event.endTime?.slice(0, 5),
    imageUrls: event.imageUrls || [],
    equipment: event.equipment || [],
  };
}

/** What the server expects: an empty price is not 0. */
function toSend(values) {
  return {
    ...values,
    capacity: Number(values.capacity),
    expectedAttendance: Number(values.expectedAttendance || 0),
    actualAttendance: Number(values.actualAttendance || 0),
    earlyBirdPrice: typedPrice(values.earlyBirdPrice),
    standardPrice: typedPrice(values.standardPrice),
    vipPrice: typedPrice(values.vipPrice),
    equipment: values.equipment.map(({ equipmentId, quantity }) => ({ equipmentId, quantity })),
  };
}

export default function EventForm({ event, busy, error, onSave, onDelete, onClose }) {
  const { t, label } = useLanguage();
  const isNew = event === "new";
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({ defaultValues: valuesOf(event) });
  const [date, startTime, endTime, equipment, imageUrls] = watch(["date", "startTime", "endTime", "equipment", "imageUrls"]);
  const set = (name) => (value) => setValue(name, value, { shouldDirty: true });

  /** The id, the name and the error of a field are always made the same way. */
  const field = (name, rules, problem = "officeEvents.required") => ({
    id: `event-${name}`,
    error: errors[name] && t(problem),
    ...register(name, rules),
  });
  const count = (name) => ({ type: "number", min: 0, inputMode: "numeric", ...field(name, { min: 0 }, "officeEvents.countError") });
  const price = (name) => ({ type: "number", min: 0, step: "0.01", ...field(name, { min: 0 }, "office.priceError") });

  return (
    <Dialog title={t(isNew ? "officeEvents.new" : "officeEvents.edit")} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit((values) => onSave(toSend(values)))}>
        <Field label={t("office.name")} maxLength={120} {...field("name", { required: true, minLength: 2 }, "office.nameError")} />
        <Field as="textarea" label={t("office.description")} maxLength={1000} {...field("description")} />
        <div className="form-row">
          <Field label={t("office.place")} maxLength={160} {...field("location", { required: true })} />
          <Field type="date" label={t("office.date")} {...field("date", { required: true })} />
        </div>
        <div className="form-row form-row-short">
          <Field type="time" label={t("officeEvents.start")} {...field("startTime", { required: true })} />
          <Field
            type="time"
            label={t("officeEvents.end")}
            help={endsNextDay({ startTime, endTime }) && t("officeEvents.endsNextDay")}
            {...field("endTime", { required: true })}
          />
        </div>
        <div className="form-row">
          <Field as="select" label={t("office.status")} {...field("status")}>
            {EVENT_STATUSES.map((value) => <option key={value} value={value}>{label("eventStatus", value)}</option>)}
          </Field>
          <Field
            type="number"
            min="1"
            label={t("officeEvents.capacity")}
            {...field("capacity", { required: true, min: 1 }, "officeEvents.capacityError")}
          />
        </div>
        <div className="form-row">
          <Field label={t("officeEvents.expected")} {...count("expectedAttendance")} />
          <Field label={t("officeEvents.present")} {...count("actualAttendance")} />
        </div>
        <div className="form-row">
          <Field label={t("officeEvents.theme")} maxLength={80} {...field("theme")} />
          <Field label={t("officeEvents.artistName")} maxLength={120} {...field("artistName")} />
        </div>
        <fieldset className="form-group">
          <legend>{t("officeEvents.prices")}</legend>
          <p className="form-help">{t("officeEvents.pricesHelp")}</p>
          <div className="form-row form-row-3">
            <Field label={t("tickets.earlyBird")} {...price("earlyBirdPrice")} />
            <Field label={t("tickets.standard")} {...price("standardPrice")} />
            <Field label={t("tickets.vip")} {...price("vipPrice")} />
          </div>
        </fieldset>
        <Field as="textarea" label={t("officeEvents.rules")} maxLength={2000} {...field("rules")} />
        <EquipmentPicker
          slot={date ? eventSlot({ date, startTime, endTime }) : null}
          eventId={isNew ? null : event.id}
          value={equipment}
          onChange={set("equipment")}
        />
        <PhotosField label={t("officeEvents.photos")} value={imageUrls} onChange={set("imageUrls")} />
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={busy}>{t("officeEvents.save")}</button>
          {!isNew && <button className="button" type="button" disabled={busy} onClick={onDelete}>{t("officeEvents.deleteAction")}</button>}
        </div>
      </form>
    </Dialog>
  );
}
