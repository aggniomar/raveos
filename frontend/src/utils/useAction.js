import { useRef, useState } from "react";
import { useLanguage } from "../context/LanguageContext.jsx";
import { useToast } from "../context/ToastContext.jsx";

/** Runs one change at a time: a second click does nothing. "error" is for the page, next to what failed. */
export function useAction() {
  const toast = useToast();
  const { serverError } = useLanguage();
  const running = useRef(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  /** Gives true when it worked. */
  async function run(action, done, failed) {
    if (running.current) {
      return false;
    }
    running.current = true;
    setBusy(true);
    setError("");
    try {
      await action();
      toast.success(done);
      return true;
    } catch (err) {
      setError(serverError(err, failed));
      return false;
    } finally {
      running.current = false;
      setBusy(false);
    }
  }

  return { run, busy, error, clear: () => setError("") };
}
