import { useId, useLayoutEffect, useRef } from "react";
import { useLanguage } from "../../context/LanguageContext.jsx";

/** A window over the page. The browser keeps the keyboard inside, and gives the focus back when it closes. */
export default function Dialog({ title, onClose, children }) {
  const { t } = useLanguage();
  const dialog = useRef(null);
  const titleId = useId();

  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  // Closing the file window of a photo field sends "cancel" too: that one is not for the dialog.
  function onCancel(event) {
    if (event.target === dialog.current) {
      event.preventDefault();
      onClose();
    }
  }

  return (
    <dialog className="dialog" ref={dialog} aria-labelledby={titleId} onCancel={onCancel}>
      <header className="dialog-head">
        <h2 id={titleId}>{title}</h2>
        <button type="button" className="text-link" onClick={onClose}>{t("common.close")}</button>
      </header>
      {children}
    </dialog>
  );
}
