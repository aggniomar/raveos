import { useEffect } from "react";
import { Link } from "react-router-dom";
import { LineBars, MonthBars } from "../components/office/Bars.jsx";
import Figures from "../components/office/Figures.jsx";
import ListState from "../components/office/ListState.jsx";
import Status from "../components/office/Status.jsx";
import { useAuth } from "../context/AuthContext.jsx";
import { useLanguage } from "../context/LanguageContext.jsx";
import { canAccess } from "../routes/access.js";
import { listBookings } from "../services/bookingService.js";
import { getDashboardStats } from "../services/dashboardService.js";
import { clubToday, formatMonth } from "../utils/clubTime.js";
import { useLoaded } from "../utils/useLoaded.js";

const nameOf = (artist) => artist?.stageName || artist?.name || "";
const sum = (items) => items.reduce((total, item) => total + item.value, 0);

async function loadAll() {
  const [stats, bookings] = await Promise.all([getDashboardStats(), listBookings()]);
  return { stats, bookings: bookings.slice(0, 6) };
}

export default function Dashboard() {
  const { t, formatDay } = useLanguage();
  const { user } = useAuth();
  const { data, loading, error, load } = useLoaded(loadAll);

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="office-page">
      <header className="office-head">
        <div>
          <h1>{t("office.dashboard")}</h1>
          <p>{t("dashboard.welcome", { name: user?.name?.split(" ")[0] || "" })} {formatDay(clubToday())}</p>
        </div>
      </header>
      <ListState loading={loading} error={error} onRetry={load}>
        {data && <Overview {...data} />}
      </ListState>
    </div>
  );
}

function Overview({ stats, bookings }) {
  const { t, label, language, money, formatMoment, serverText } = useLanguage();
  const { role } = useAuth();
  const isStaff = role === "STAFF";
  const byRevenue = stats.revenuePerMonth.length > 0;
  const months = (byRevenue ? stats.revenuePerMonth : stats.eventsPerMonth)
    .map((month) => ({ value: month.value, name: formatMonth(month.label, language), text: byRevenue ? money(month.value) : month.value }));
  const counts = (group, values) => Object.entries(values || {}).map(([status, value]) => ({ name: label(group, status), value }));
  const nights = counts("eventStatus", stats.eventsByStatus);
  const requests = counts("bookingStatus", stats.bookingsByStatus);
  const attendance = (stats.attendanceByEvent || []).map((item) => ({ name: item.label, value: item.value }));
  const activity = stats.recentActivity || [];

  return (
    <>
      <Figures items={[
        !isStaff && { label: t("dashboard.revenue"), value: money(stats.revenue), help: t("dashboard.revenueHelp") },
        { label: t("dashboard.upcoming"), value: stats.upcomingEvents, help: t("dashboard.upcomingHelp") },
        { label: t("dashboard.attendance"), value: stats.attendance, help: t("dashboard.attendanceHelp") },
        { label: t("office.bookings"), value: stats.totalBookings },
        { label: t("dashboard.allNights"), value: stats.totalEvents },
        { label: t("office.artists"), value: stats.totalArtists },
        { label: t("office.equipment"), value: stats.totalEquipment },
        !isStaff && { label: t("office.users"), value: stats.totalUsers },
      ].filter(Boolean)} />

      <QuickActions isStaff={isStaff} />

      <div className="panels">
        <Panel wide title={t(byRevenue ? "dashboard.revenueByMonth" : "dashboard.nightsByMonth")}
          empty={sum(months) === 0 && t(byRevenue ? "dashboard.noRevenue" : "dashboard.noNightsInMonths")}>
          <MonthBars items={months} />
        </Panel>
        <Panel title={t("dashboard.nightsByStatus")} empty={sum(nights) === 0 && t("dashboard.noNights")}>
          <LineBars items={nights} />
        </Panel>
        <Panel title={t("dashboard.bookingsByStatus")} empty={sum(requests) === 0 && t("dashboard.noBookings")}>
          <LineBars items={requests} />
        </Panel>
        <Panel wide title={t("dashboard.attendanceByNight")} empty={attendance.length === 0 && t("dashboard.noAttendance")}>
          <LineBars items={attendance} />
        </Panel>
        <Panel
          title={t("dashboard.recentBookings")}
          empty={bookings.length === 0 && t("dashboard.noRecentBookings")}
          actions={(
            <>
              {bookings.length > 0 && (
                <button className="text-link" type="button" onClick={() => exportBookings(bookings, t, label)}>{t("dashboard.export")}</button>
              )}
              <Link className="text-link" to="/bookings">{t("dashboard.seeAll")}</Link>
            </>
          )}
        >
          <RecentBookings bookings={bookings} />
        </Panel>
        <Panel
          title={t("dashboard.recentActivity")}
          empty={activity.length === 0 && t("dashboard.noActivity")}
          actions={canAccess("/activity", role) && <Link className="text-link" to="/activity">{t("dashboard.seeAll")}</Link>}
        >
          <ul className="short-list">
            {activity.map((item, index) => (
              <li key={`${item.type}-${item.at}-${index}`}>
                <div>
                  <strong>{serverText(item.title)}</strong>
                  <small>{label("activityType", item.type)}{item.at && `, ${formatMoment(item.at)}`}</small>
                </div>
                <Status of={item.type === "EVENT" ? "eventStatus" : "bookingStatus"} value={item.status} />
              </li>
            ))}
          </ul>
        </Panel>
      </div>
    </>
  );
}

function Panel({ title, wide, empty, actions, children }) {
  return (
    <section className={wide ? "panel panel-wide glass" : "panel glass"}>
      <header className="panel-head">
        <h2>{title}</h2>
        {actions && <div className="panel-actions">{actions}</div>}
      </header>
      {empty ? <p>{empty}</p> : children}
    </section>
  );
}

function QuickActions({ isStaff }) {
  const { t } = useLanguage();
  return (
    <nav className="actions" aria-label={t("dashboard.quickActions")}>
      {!isStaff && <Link className="button" to="/events">{t("dashboard.newNight")}</Link>}
      {!isStaff && <Link className="button" to="/artists">{t("dashboard.newArtist")}</Link>}
      <Link className="button" to="/bookings">{t("dashboard.newBooking")}</Link>
      <Link className="button" to="/tickets">{t("officeTickets.new")}</Link>
      {!isStaff && <Link className="button" to="/equipment">{t("dashboard.newEquipment")}</Link>}
    </nav>
  );
}

function RecentBookings({ bookings }) {
  const { money, formatDay } = useLanguage();
  return (
    <ul className="short-list">
      {bookings.map((booking) => (
        <li key={booking.id}>
          <div>
            <strong>{booking.event?.name || booking.eventId}</strong>
            <small>{[nameOf(booking.artist), formatDay(booking.bookingDate), money(booking.amount)].filter(Boolean).join(", ")}</small>
          </div>
          <Status of="bookingStatus" value={booking.status} />
        </li>
      ))}
    </ul>
  );
}

function exportBookings(bookings, t, label) {
  const rows = [
    [t("office.night"), t("office.artist"), t("office.date"), t("office.priceDh"), t("office.status")],
    ...bookings.map((booking) => [
      booking.event?.name || booking.eventId,
      nameOf(booking.artist),
      booking.bookingDate || "",
      booking.amount || 0,
      label("bookingStatus", booking.status),
    ]),
  ];
  const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll('"', '""')}"`).join(",")).join("\n");
  // Without the first character, Excel does not read the accents.
  const url = URL.createObjectURL(new Blob(["\uFEFF", csv], { type: "text/csv;charset=utf-8" }));
  const link = document.createElement("a");
  link.href = url;
  link.download = "raveos-recent-bookings.csv";
  link.click();
  URL.revokeObjectURL(url);
}
