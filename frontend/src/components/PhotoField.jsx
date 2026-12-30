import { useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext.jsx";
import { uploadImage } from "../services/uploadService.js";

/** One photo: it is sent as soon as it is chosen, and the form keeps its address. */
export default function PhotoField({ label, value, onChange }) {
  const { t, serverError } = useLanguage();
  const input = useRef(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function send(file) {
    if (!file) {
      return;
    }
    setSending(true);
    setError("");
    try {
      onChange((await uploadImage(file)).url);
    } catch (err) {
      setError(serverError(err, t("artistProfile.photoError")));
    } finally {
      setSending(false);
      input.current.value = "";
    }
  }

  return (
    <fieldset className="form-field">
      <legend>{label}</legend>
      {value && <img className="photo-preview" src={value} alt="" />}
      <div className="actions">
        <button className="button" type="button" disabled={sending} onClick={() => input.current.click()}>
          {t(sending ? "artistProfile.photoSending" : value ? "artistProfile.photoReplace" : "artistProfile.photoChoose")}
        </button>
        {value && (
          <button className="button" type="button" disabled={sending} onClick={() => onChange("")}>
            {t("artistProfile.photoRemove")}
          </button>
        )}
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : <p className="form-help">{t("artistProfile.photoHelp")}</p>}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        aria-label={label}
        hidden
        onChange={(event) => send(event.target.files[0])}
      />
    </fieldset>
  );
}
