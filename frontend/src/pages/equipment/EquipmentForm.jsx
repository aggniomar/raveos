import { useForm } from "react-hook-form";
import { Field } from "../../components/Field.jsx";
import PhotoField from "../../components/PhotoField.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";

export const EQUIPMENT_STATUSES = ["AVAILABLE", "IN_USE", "MAINTENANCE"];
const NEW_ITEM = { name: "", category: "", quantity: 1, availableQuantity: 1, status: "AVAILABLE", description: "", imageUrl: "" };

export default function EquipmentForm({ item, busy, error, onSave, onDelete, onClose }) {
  const { t, label } = useLanguage();
  const isNew = item === "new";
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({ defaultValues: isNew ? NEW_ITEM : item });

  function send(values) {
    onSave({ ...values, quantity: Number(values.quantity), availableQuantity: Number(values.availableQuantity) });
  }

  return (
    <Dialog title={t(isNew ? "officeEquipment.new" : "officeEquipment.edit")} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit(send)}>
        <Field
          id="equipment-name"
          label={t("office.name")}
          maxLength={80}
          error={errors.name && t("office.nameError")}
          {...register("name", { required: true, minLength: 2 })}
        />
        <Field
          id="equipment-category"
          label={t("officeEquipment.category")}
          maxLength={60}
          error={errors.category && t("officeEquipment.categoryError")}
          {...register("category", { required: true })}
        />
        <div className="form-row">
          <Field
            type="number"
            min="1"
            id="equipment-quantity"
            label={t("officeEquipment.quantity")}
            error={errors.quantity && t("officeEquipment.quantityError")}
            {...register("quantity", { required: true, min: 1 })}
          />
          <Field
            type="number"
            min="0"
            id="equipment-available"
            label={t("officeEquipment.availableQuantity")}
            error={errors.availableQuantity && t("officeEquipment.availableError")}
            {...register("availableQuantity", {
              required: true, min: 0, validate: (value, all) => Number(value) <= Number(all.quantity),
            })}
          />
        </div>
        <Field as="select" id="equipment-status" label={t("office.status")} {...register("status")}>
          {EQUIPMENT_STATUSES.map((value) => <option key={value} value={value}>{label("equipmentStatus", value)}</option>)}
        </Field>
        <PhotoField
          label={t("officeEquipment.photo")}
          value={watch("imageUrl")}
          onChange={(url) => setValue("imageUrl", url, { shouldDirty: true })}
        />
        <Field as="textarea" id="equipment-description" label={t("office.description")} maxLength={500} {...register("description")} />
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={busy}>{t("officeEquipment.save")}</button>
          {!isNew && <button className="button" type="button" disabled={busy} onClick={onDelete}>{t("officeEquipment.deleteAction")}</button>}
        </div>
      </form>
    </Dialog>
  );
}
