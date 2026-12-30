import { Suspense, lazy } from "react";
import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "../components/AppLayout.jsx";
import Loading from "../components/Loading.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import RoleLanding from "../components/RoleLanding.jsx";
import SiteLayout from "../components/SiteLayout.jsx";
import OfficeLayout from "../components/office/OfficeLayout.jsx";
import FrontPage from "../pages/customer/FrontPage.jsx";
import { ROUTE_ROLES } from "./access.js";

// Each page is its own file, loaded when it is opened. The front page is ready at once.
const Login = lazy(() => import("../pages/Login.jsx"));
const Register = lazy(() => import("../pages/Register.jsx"));
const Dashboard = lazy(() => import("../pages/Dashboard.jsx"));
const Unauthorized = lazy(() => import("../pages/Unauthorized.jsx"));
const Users = lazy(() => import("../pages/users/Users.jsx"));
const Events = lazy(() => import("../pages/events/Events.jsx"));
const EventCalendar = lazy(() => import("../pages/events/EventCalendar.jsx"));
const Activity = lazy(() => import("../pages/activity/Activity.jsx"));
const Artists = lazy(() => import("../pages/artists/Artists.jsx"));
const ArtistApplications = lazy(() => import("../pages/artists/ArtistApplications.jsx"));
const Equipment = lazy(() => import("../pages/equipment/Equipment.jsx"));
const Bookings = lazy(() => import("../pages/bookings/Bookings.jsx"));
const Tickets = lazy(() => import("../pages/tickets/Tickets.jsx"));
const BookArtist = lazy(() => import("../pages/customer/BookArtist.jsx"));
const Nights = lazy(() => import("../pages/customer/Nights.jsx"));
const Reserve = lazy(() => import("../pages/customer/Reserve.jsx"));
const ReservationSaved = lazy(() => import("../pages/customer/ReservationSaved.jsx"));
const Reservations = lazy(() => import("../pages/reservations/Reservations.jsx"));
const Settings = lazy(() => import("../pages/Settings.jsx"));
const PrivacyPolicy = lazy(() => import("../pages/PrivacyPolicy.jsx"));
const PrivacyAccount = lazy(() => import("../pages/PrivacyAccount.jsx"));

export default function AppRoutes() {
  return (
    <Suspense fallback={<Loading />}>
      <Routes>
        <Route path="/" element={<RoleLanding />} />
        <Route path="/home" element={<FrontPage />} />
        <Route element={<SiteLayout />}>
          <Route path="/join-party" element={<Nights />} />
          <Route path="/reserve/:eventId" element={<Reserve />} />
          <Route path="/reservation" element={<ReservationSaved />} />
          <Route path="/book-artist" element={<BookArtist />} />
          <Route path="/privacy" element={<PrivacyPolicy />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />
          <Route element={<ProtectedRoute />}>
            <Route path="/unauthorized" element={<Unauthorized />} />
            <Route path="/privacy-account" element={<PrivacyAccount />} />
          </Route>
        </Route>
        <Route element={<OfficeLayout />}>
          <Route element={<ProtectedRoute roles={ROUTE_ROLES["/dashboard"]} />}>
            <Route path="/reservations" element={<Reservations />} />
            <Route path="/tickets" element={<Tickets />} />
          </Route>
        </Route>
        <Route element={<AppLayout />}>
          <Route element={<ProtectedRoute />}>
            <Route element={<ProtectedRoute roles={ROUTE_ROLES["/dashboard"]} />}>
              <Route path="/dashboard" element={<Dashboard />} />
              <Route path="/events" element={<Events />} />
              <Route path="/calendar" element={<EventCalendar />} />
              <Route path="/artists" element={<Artists />} />
              <Route path="/artist-applications" element={<ArtistApplications />} />
              <Route path="/equipment" element={<Equipment />} />
              <Route path="/settings" element={<Settings />} />
            </Route>
            <Route element={<ProtectedRoute roles={ROUTE_ROLES["/bookings"]} />}>
              <Route path="/bookings" element={<Bookings />} />
            </Route>
            <Route element={<ProtectedRoute roles={ROUTE_ROLES["/activity"]} />}>
              <Route path="/activity" element={<Activity />} />
            </Route>
            <Route element={<ProtectedRoute roles={ROUTE_ROLES["/users"]} />}>
              <Route path="/users" element={<Users />} />
            </Route>
          </Route>
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </Suspense>
  );
}
