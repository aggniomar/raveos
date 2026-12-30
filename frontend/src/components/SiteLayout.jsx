import { Suspense } from "react";
import { Outlet } from "react-router-dom";
import Loading from "./Loading.jsx";
import SiteFooter from "./SiteFooter.jsx";
import SiteHeader from "./SiteHeader.jsx";

/** Around every rebuilt page: the header and the footer stay, only the page changes. */
export default function SiteLayout() {
  return (
    <div className="site">
      <SiteHeader />
      <main id="main">
        <Suspense fallback={<Loading />}>
          <Outlet />
        </Suspense>
      </main>
      <SiteFooter />
    </div>
  );
}
