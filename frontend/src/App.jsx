import { useEffect } from "react";
import { useLocation, useNavigationType } from "react-router-dom";
import AppRoutes from "./routes/AppRoutes.jsx";

export default function App() {
  const { pathname } = useLocation();
  const navigation = useNavigationType();

  // A new page starts at its top. The browser keeps the place itself for Back and Forward.
  useEffect(() => {
    if (navigation !== "POP") {
      window.scrollTo(0, 0);
    }
  }, [pathname, navigation]);

  return <AppRoutes />;
}
