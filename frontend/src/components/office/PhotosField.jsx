import { useRef, useState } from "react";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { uploadImage } from "../../services/uploadService.js";

/** Several photos: they are sent as soon as they are chosen, and the form keeps their addresses. The first one is the main one. */
export default function PhotosField({ label, value, onChange }) {
  const { t, serverError } = useLanguage();
  const input = useRef(null);
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");

  async function send(files) {
    setSending(true);
    setError("");
    const sent = [];
    try {
      for (const file of files) {
        sent.push((await uploadImage(file)).url);
      }
    } catch (err) {
      setError(serverError(err, t("artistProfile.photoError")));
    } finally {
      // After an error, the photos that arrived before it are kept.
      onChange([...value, ...sent]);
      setSending(false);
      input.current.value = "";
    }
  }

  return (
    <fieldset className="form-field">
      <legend>{label}</legend>
      {value.length > 0 && (
        <ul className="photos">
          {value.map((url, index) => (
            <li key={url}>
              <img src={url} alt="" />
              <button className="text-link" type="button" onClick={() => onChange(value.filter((other) => other !== url))}>
                {t("artistProfile.photoRemove")}<span className="for-readers"> {index + 1}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="actions">
        <button className="button" type="button" disabled={sending} onClick={() => input.current.click()}>
          {t(sending ? "artistProfile.photoSending" : "office.addPhotos")}
        </button>
      </div>
      {error ? <p className="form-error" role="alert">{error}</p> : <p className="form-help">{t("artistProfile.photoHelp")}</p>}
      <input
        ref={input}
        type="file"
        accept="image/jpeg,image/png,image/webp,image/gif"
        aria-label={label}
        multiple
        hidden
        onChange={(event) => send([...event.target.files])}
      />
    </fieldset>
  );
}
