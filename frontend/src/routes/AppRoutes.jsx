import { Navigate, Route, Routes } from "react-router-dom";
import AppLayout from "../components/AppLayout.jsx";
import ProtectedRoute from "../components/ProtectedRoute.jsx";
import RoleLanding from "../components/RoleLanding.jsx";
import { ROUTE_ROLES } from "./access.js";
import Login from "../pages/Login.jsx";
import Register from "../pages/Register.jsx";
import Dashboard from "../pages/Dashboard.jsx";
import Unauthorized from "../pages/Unauthorized.jsx";
import Users from "../pages/users/Users.jsx";
import Events from "../pages/events/Events.jsx";
import EventCalendar from "../pages/events/EventCalendar.jsx";
import Activity from "../pages/activity/Activity.jsx";
import Artists from "../pages/artists/Artists.jsx";
import ArtistApplications from "../pages/artists/ArtistApplications.jsx";
import Equipment from "../pages/equipment/Equipment.jsx";
import Bookings from "../pages/bookings/Bookings.jsx";
import Tickets from "../pages/tickets/Tickets.jsx";
import CustomerHome from "../pages/customer/CustomerHome.jsx";
import BookArtist from "../pages/customer/BookArtist.jsx";
import JoinParty from "../pages/customer/JoinParty.jsx";
import Reserve from "../pages/customer/Reserve.jsx";
import ReservationSaved from "../pages/customer/ReservationSaved.jsx";
import Reservations from "../pages/reservations/Reservations.jsx";
import Settings from "../pages/Settings.jsx";
import PrivacyPolicy from "../pages/PrivacyPolicy.jsx";
import PrivacyAccount from "../pages/PrivacyAccount.jsx";

export default function AppRoutes() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/register" element={<Register />} />
      <Route path="/privacy" element={<PrivacyPolicy />} />
      <Route element={<AppLayout />}>
        <Route path="/" element={<RoleLanding />} />
        <Route path="/home" element={<CustomerHome />} />
        <Route path="/book-artist" element={<BookArtist />} />
        <Route path="/join-party" element={<JoinParty />} />
        <Route path="/reserve/:eventId" element={<Reserve />} />
        <Route path="/reservation" element={<ReservationSaved />} />
        <Route element={<ProtectedRoute />}>
          <Route path="/unauthorized" element={<Unauthorized />} />
          <Route path="/privacy-account" element={<PrivacyAccount />} />
          <Route element={<ProtectedRoute roles={ROUTE_ROLES["/dashboard"]} />}>
            <Route path="/dashboard" element={<Dashboard />} />
            <Route path="/events" element={<Events />} />
            <Route path="/calendar" element={<EventCalendar />} />
            <Route path="/artists" element={<Artists />} />
            <Route path="/artist-applications" element={<ArtistApplications />} />
            <Route path="/equipment" element={<Equipment />} />
            <Route path="/reservations" element={<Reservations />} />
            <Route path="/tickets" element={<Tickets />} />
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
  );
}
