import { createContext, useCallback, useContext, useLayoutEffect, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "./LanguageContext.jsx";

const ToastContext = createContext(null);

let toastId = 0;

export function ToastProvider({ children }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState([]);
  const [question, setQuestion] = useState(null);
  const confirmResolver = useRef(null);

  const dismiss = useCallback((id) => {
    setToasts((current) => current.filter((toast) => toast.id !== id));
  }, []);

  const push = useCallback((type, message) => {
    const text = String(message || "").trim();
    if (!text) {
      return;
    }
    const id = ++toastId;
    setToasts((current) => [...current.slice(-4), { id, type, message: text }]);
    window.setTimeout(() => dismiss(id), 3800);
  }, [dismiss]);

  /** Asks before something that cannot be undone. Gives true or false. */
  const confirm = useCallback((message, options = {}) => {
    return new Promise((resolve) => {
      confirmResolver.current?.(false);
      confirmResolver.current = resolve;
      setQuestion({ message, ...options });
    });
  }, []);

  function answer(result) {
    confirmResolver.current?.(result);
    confirmResolver.current = null;
    setQuestion(null);
  }

  const value = useMemo(
    () => ({
      success: (message) => push("success", message),
      error: (message) => push("error", message),
      info: (message) => push("info", message),
      confirm,
    }),
    [push, confirm]
  );

  return (
    <ToastContext.Provider value={value}>
      {children}
      {createPortal(
        <>
          <div className="toast-stack" aria-live="polite">
            {toasts.map((toast) => (
              <div key={toast.id} className={`toast-popup toast-${toast.type}`} role="status">
                <p>{toast.message}</p>
                <button type="button" className="toast-close" aria-label={t("common.close")} onClick={() => dismiss(toast.id)}>
                  ×
                </button>
              </div>
            ))}
          </div>
          {question && <Question {...question} onAnswer={answer} />}
        </>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

function Question({ message, confirmLabel, cancelLabel, onAnswer }) {
  const { t } = useLanguage();
  const dialog = useRef(null);

  // The browser puts it over every other window. The safe answer comes first, so it has the focus.
  useLayoutEffect(() => {
    const element = dialog.current;
    element.showModal();
    return () => element.close();
  }, []);

  function onCancel(event) {
    event.preventDefault();
    onAnswer(false);
  }

  return (
    <dialog className="question" role="alertdialog" aria-label={message} ref={dialog} onCancel={onCancel}>
      <p>{message}</p>
      <div className="question-actions">
        <button className="button" type="button" onClick={() => onAnswer(false)}>{cancelLabel || t("common.cancel")}</button>
        <button className="button button-main" type="button" onClick={() => onAnswer(true)}>{confirmLabel || t("common.confirm")}</button>
      </div>
    </dialog>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
