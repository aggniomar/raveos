import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import Snow from "./components/Snow.jsx";
import AppRoutes from "./routes/AppRoutes.jsx";
import { applyPreferences, loadPreferences } from "./utils/uiPreferences.js";

export default function App() {
  const { pathname, hash } = useLocation();
  const navigation = useNavigationType();

  useEffect(() => {
    applyPreferences(loadPreferences());
  }, []);

  // A new page starts at its top, unless the link names a part of it. The browser keeps the place itself for Back and Forward.
  useEffect(() => {
    if (navigation !== "POP" && !hash) {
      window.scrollTo(0, 0);
    }
  }, [pathname, hash, navigation]);

  return (
    <>
      <Snow />
      <AppRoutes />
    </>
  );
}
