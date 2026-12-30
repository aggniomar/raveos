import { useEffect, useState } from "react";
import { useLanguage } from "../context/LanguageContext.jsx";
import {
  listMyArtistBookingRequests,
  markArtistRequestNotificationsRead,
} from "../services/artistBookingRequestService.js";

export default function CustomerNotifications() {
  const { t, formatDay } = useLanguage();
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
      <button className="notification-close" type="button" onClick={dismiss} aria-label={t("common.close")}>×</button>
      <p className="notification-title">{t("artists.answerTitle")}</p>
      {notifications.map((request) => (
        <div className="notification-item" key={request.id}>
          <p>
            {t(request.status === "CONFIRMED" ? "artists.answerConfirmed" : "artists.answerDeclined", {
              artist: request.artistName,
              eventType: request.eventType,
              date: formatDay(request.eventDate),
            })}
          </p>
          {request.managerMessage && <small>{request.managerMessage}</small>}
        </div>
      ))}
    </aside>
  );
}
