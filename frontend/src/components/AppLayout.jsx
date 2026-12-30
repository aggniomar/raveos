import { Suspense, useEffect } from "react";
import { Outlet } from "react-router-dom";
import Loading from "./Loading.jsx";
import Navbar from "./Navbar.jsx";
import Sidebar from "./Sidebar.jsx";
import { applyPreferences, loadPreferences } from "../utils/uiPreferences.js";

export default function AppLayout() {
  useEffect(() => {
    applyPreferences(loadPreferences());
  }, []);

  return (
    <>
      <div className="sidebar-dock" aria-label="Main navigation">
        <Sidebar />
      </div>
      <div className="app-shell">
        <div className="main">
          <Navbar />
          {/* The pages in the old look only exist in English. */}
          <div className="content" lang="en">
            <Suspense fallback={<Loading />}>
              <Outlet />
            </Suspense>
          </div>
        </div>
      </div>
    </>
  );
}
