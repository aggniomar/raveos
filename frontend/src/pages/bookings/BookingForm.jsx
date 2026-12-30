import { useForm } from "react-hook-form";
import { Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { artistName } from "../../utils/photos.js";

export const BOOKING_STATUSES = ["PENDING", "CONFIRMED", "CANCELLED", "COMPLETED"];
const NEW_BOOKING = { eventId: "", artistId: "", bookingDate: "", status: "PENDING", amount: "", notes: "" };

/** The night gives its date, and the artist gives their price. Both can be changed after. */
export default function BookingForm({ booking, events, artists, busy, error, onSave, onDelete, onClose }) {
  const { t, label } = useLanguage();
  const isNew = booking === "new";
  const { register, handleSubmit, setValue, watch, formState: { errors } } = useForm({
    defaultValues: isNew ? NEW_BOOKING : { ...booking, artistId: booking.artistId || "" },
  });
  const night = events.find((event) => event.id === watch("eventId"));

  function chooseNight(id) {
    const date = events.find((event) => event.id === id)?.date || "";
    setValue("bookingDate", date, { shouldDirty: true, shouldValidate: Boolean(date) });
  }

  function chooseArtist(id) {
    const price = artists.find((artist) => artist.id === id)?.bookingPrice ?? 0;
    setValue("amount", price, { shouldDirty: true, shouldValidate: true });
  }

  function send(values) {
    onSave({ ...values, artistId: values.artistId || null, amount: Number(values.amount) });
  }

  return (
    <Dialog title={t(isNew ? "officeBookings.new" : "officeBookings.edit")} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit(send)}>
        <Field
          as="select"
          id="booking-night"
          label={t("office.night")}
          help={night && `${night.startTime?.slice(0, 5)} – ${night.endTime?.slice(0, 5)}, ${night.location}`}
          error={errors.eventId && t("officeTickets.nightError")}
          {...register("eventId", { required: true, onChange: (event) => chooseNight(event.target.value) })}
        >
          <option value="">{t("office.chooseNight")}</option>
          {events.map((event) => <option key={event.id} value={event.id}>{event.name}</option>)}
        </Field>
        <Field
          as="select"
          id="booking-artist"
          label={t("office.artist")}
          {...register("artistId", { onChange: (event) => chooseArtist(event.target.value) })}
        >
          <option value="">{t("officeBookings.noArtist")}</option>
          {artists.map((artist) => <option key={artist.id} value={artist.id}>{artistName(artist)}</option>)}
        </Field>
        <div className="form-row">
          <Field
            type="date"
            id="booking-date"
            label={t("office.date")}
            help={t("officeBookings.dateHelp")}
            error={errors.bookingDate && t("officeEvents.required")}
            {...register("bookingDate", { required: true })}
          />
          <Field
            type="number"
            min="0"
            step="0.01"
            id="booking-amount"
            label={t("officeBookings.amountDh")}
            help={t("officeBookings.amountHelp")}
            error={errors.amount && t("office.priceError")}
            {...register("amount", { required: true, min: 0 })}
          />
        </div>
        <Field as="select" id="booking-status" label={t("office.status")} {...register("status")}>
          {BOOKING_STATUSES.map((value) => <option key={value} value={value}>{label("bookingStatus", value)}</option>)}
        </Field>
        <Field as="textarea" id="booking-notes" label={t("officeBookings.notes")} maxLength={500} {...register("notes")} />
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={busy}>{t("officeBookings.save")}</button>
          {!isNew && <button className="button" type="button" disabled={busy} onClick={onDelete}>{t("officeBookings.deleteAction")}</button>}
        </div>
      </form>
    </Dialog>
  );
}
