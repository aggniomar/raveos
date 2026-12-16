import { useState } from "react";
import BrandLogo from "../components/BrandLogo.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import {
  defaultPreferences,
  loadPreferences,
  savePreferences,
} from "../utils/uiPreferences.js";

export default function Settings() {
  const { user } = useAuth();
  const toast = useToast();
  const [preferences, setPreferences] = useState(loadPreferences);

  function update(name, value) {
    setPreferences((current) => ({ ...current, [name]: value }));
  }

  function submit(event) {
    event.preventDefault();
    savePreferences(preferences);
    toast.success("Your display preferences were saved.");
  }

  function reset() {
    setPreferences(defaultPreferences);
    savePreferences(defaultPreferences);
    toast.success("Your display preferences were saved.");
  }

  return (
    <div className="settings-page">
      <div className="page-header">
        <div>
          <h1 className="page-title">System settings</h1>
          <p className="subtitle">Personalize how the RaveOS workspace appears on this device.</p>
        </div>
      </div>

      <div className="settings-layout">
        <form className="card settings-card" onSubmit={submit}>
          <div className="settings-card-head">
            <div>
              <h2>Appearance</h2>
              <p>Control spacing and motion across the dashboard.</p>
            </div>
          </div>

          <div className="setting-row">
            <div>
              <strong>Interface density</strong>
              <small>Compact fits more data on screen; comfortable adds breathing room.</small>
            </div>
            <select value={preferences.density} onChange={(event) => update("density", event.target.value)}>
              <option value="compact">Compact</option>
              <option value="comfortable">Comfortable</option>
            </select>
          </div>

          <label className="setting-row setting-toggle">
            <div>
              <strong>Reduce motion</strong>
              <small>Disable non-essential interface transitions.</small>
            </div>
            <input
              type="checkbox"
              checked={preferences.reducedMotion}
              onChange={(event) => update("reducedMotion", event.target.checked)}
            />
          </label>

          <div className="settings-actions">
            <button className="btn" type="submit">Save preferences</button>
            <button className="btn secondary" type="button" onClick={reset}>Restore defaults</button>
          </div>
        </form>

        <aside className="card settings-card account-summary">
          <div className="settings-avatar">{(user?.name || "R").slice(0, 1).toUpperCase()}</div>
          <h2>{user?.name}</h2>
          <p>{user?.email}</p>
          <span className="settings-role">{user?.role}</span>
          <BrandLogo variant="inline" />
          <div className="settings-meta">
            <div><span>Workspace</span><strong>Rave Club Morocco · RaveOS</strong></div>
            <div><span>Session security</span><strong>JWT protected</strong></div>
            <div><span>Database</span><strong>MongoDB Atlas</strong></div>
          </div>
        </aside>
      </div>
    </div>
  );
}
