import { useEffect, useState } from "react";
import StatusBadge from "./StatusBadge.jsx";
import {
  listMyArtistBookingRequests,
  markArtistRequestNotificationsRead,
} from "../services/artistBookingRequestService.js";

export default function CustomerNotifications() {
  const [notifications, setNotifications] = useState([]);

  useEffect(() => {
    listMyArtistBookingRequests()
      .then((requests) => setNotifications(
        requests.filter((request) => request.status !== "PENDING" && !request.notificationRead)
      ))
      .catch(() => {
        // A notification failure should never block the rest of the customer interface.
      });
  }, []);

  async function dismiss() {
    setNotifications([]);
    try {
      await markArtistRequestNotificationsRead();
    } catch {
      // The notification may appear again on the next sign-in if acknowledgement fails.
    }
  }

  if (notifications.length === 0) {
    return null;
  }

  return (
    <aside className="customer-notification" role="status">
      <button className="notification-close" type="button" onClick={dismiss} aria-label="Dismiss">×</button>
      <span className="eyebrow">Booking update</span>
      {notifications.map((request) => (
        <div className="notification-item" key={request.id}>
          <div>
            <strong>{request.artistName}</strong>
            <StatusBadge value={request.status} />
          </div>
          <p>
            Your request for {request.eventType} on {request.eventDate} was {request.status.toLowerCase()}.
          </p>
          {request.managerMessage && <small>{request.managerMessage}</small>}
        </div>
      ))}
    </aside>
  );
}
