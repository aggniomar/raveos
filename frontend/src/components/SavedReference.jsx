import { useLanguage } from "../context/LanguageContext.jsx";

/** A saved reference, and the button that opens WhatsApp when the club has a number. */
export default function SavedReference({ reference, url, send, keep, openText = "saved.openWhatsapp" }) {
  const { t } = useLanguage();
  return (
    <div className="saved">
      <p>{t("saved.reference")}</p>
      <p className="saved-reference">{reference}</p>
      <p>{t(url ? send : keep)}</p>
      {url && (
        <a className="button button-main" href={url} target="_blank" rel="noopener noreferrer">{t(openText)}</a>
      )}
    </div>
  );
}
