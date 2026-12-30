import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { AuthProvider } from "./context/AuthContext.jsx";
import { LanguageProvider } from "./context/LanguageContext.jsx";
import { ToastProvider } from "./context/ToastContext.jsx";
import "./styles/site.css";

// After an update of the site, an open tab asks for page files that no longer exist: load the new version, once.
window.addEventListener("vite:preloadError", (event) => {
  const last = Number(sessionStorage.getItem("raveos_reloaded"));
  if (Date.now() - last > 60_000) {
    event.preventDefault();
    sessionStorage.setItem("raveos_reloaded", Date.now());
    window.location.reload();
  }
});

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <LanguageProvider>
        <AuthProvider>
          <ToastProvider>
            <App />
          </ToastProvider>
        </AuthProvider>
      </LanguageProvider>
    </BrowserRouter>
  </React.StrictMode>
);
