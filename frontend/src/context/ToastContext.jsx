import { createContext, useCallback, useContext, useMemo, useRef, useState } from "react";
import { createPortal } from "react-dom";
import { useLanguage } from "./LanguageContext.jsx";

const ToastContext = createContext(null);

let toastId = 0;

export function ToastProvider({ children }) {
  const { t } = useLanguage();
  const [toasts, setToasts] = useState([]);
  const [confirmState, setConfirmState] = useState(null);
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

  const confirm = useCallback((message, options = {}) => {
    return new Promise((resolve) => {
      if (confirmResolver.current) {
        confirmResolver.current(false);
      }
      confirmResolver.current = resolve;
      setConfirmState({
        message: String(message || "Are you sure?"),
        confirmLabel: options.confirmLabel || "Confirm",
        cancelLabel: options.cancelLabel || "Cancel",
        danger: Boolean(options.danger),
      });
    });
  }, []);

  function closeWithEscape(event) {
    if (event.key === "Escape") {
      settleConfirm(false);
    }
  }

  function settleConfirm(result) {
    const resolve = confirmResolver.current;
    confirmResolver.current = null;
    setConfirmState(null);
    resolve?.(result);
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
          {confirmState && (
            <div className="toast-confirm-backdrop" role="presentation" onClick={() => settleConfirm(false)} onKeyDown={closeWithEscape}>
              <div
                className={`toast-confirm${confirmState.danger ? " is-danger" : ""}`}
                role="alertdialog"
                aria-modal="true"
                aria-label={confirmState.message}
                onClick={(event) => event.stopPropagation()}
              >
                <p>{confirmState.message}</p>
                <div className="toast-confirm-actions">
                  <button className="btn secondary" type="button" autoFocus onClick={() => settleConfirm(false)}>
                    {confirmState.cancelLabel}
                  </button>
                  <button
                    className={`btn${confirmState.danger ? " danger" : ""}`}
                    type="button"
                    onClick={() => settleConfirm(true)}
                  >
                    {confirmState.confirmLabel}
                  </button>
                </div>
              </div>
            </div>
          )}
        </>,
        document.body
      )}
    </ToastContext.Provider>
  );
}

export function useToast() {
  const context = useContext(ToastContext);
  if (!context) {
    throw new Error("useToast must be used within ToastProvider");
  }
  return context;
}
