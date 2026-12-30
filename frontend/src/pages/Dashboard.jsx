import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import {
  Chart as ChartJS,
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip,
} from "chart.js";
import { Bar, Doughnut, Line } from "react-chartjs-2";
import { useAuth } from "../context/AuthContext.jsx";
import { useToast } from "../context/ToastContext.jsx";
import Loading from "../components/Loading.jsx";
import StatusBadge from "../components/StatusBadge.jsx";
import { Icon } from "../components/icons.jsx";
import { getDashboardStats } from "../services/dashboardService.js";
import { listBookings } from "../services/bookingService.js";
import { getErrorMessage } from "../services/api.js";
import { money } from "../utils/money.js";

ChartJS.register(
  ArcElement,
  BarElement,
  CategoryScale,
  Filler,
  Legend,
  LinearScale,
  LineElement,
  PointElement,
  Tooltip
);

const chartOptions = {
  responsive: true,
  maintainAspectRatio: false,
  plugins: {
    legend: { display: false },
  },
  scales: {
    x: { ticks: { color: "#6B7280" }, grid: { display: false } },
    y: { ticks: { color: "#6B7280" }, grid: { color: "#F3F4F6" }, beginAtZero: true },
  },
};

const doughnutOptions = {
  responsive: true,
  maintainAspectRatio: false,
  cutout: "68%",
  plugins: {
    legend: { position: "bottom", labels: { color: "#6B7280", boxWidth: 10, usePointStyle: true } },
  },
};

const barOptions = {
  ...chartOptions,
  plugins: {
    legend: { display: false },
    tooltip: { callbacks: { title: (items) => items[0]?.label || "" } },
  },
  scales: {
    ...chartOptions.scales,
    x: {
      ...chartOptions.scales.x,
      ticks: { color: "#6B7280", maxRotation: 40, minRotation: 0 },
    },
  },
};

function formatWhen(value) {
  if (!value) {
    return "—";
  }
  const date = new Date(value);
  return Number.isNaN(date.getTime()) ? value : date.toLocaleString();
}

export default function Dashboard() {
  const { role, user } = useAuth();
  const toast = useToast();
  const [stats, setStats] = useState(null);
  const [bookings, setBookings] = useState([]);
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    Promise.all([getDashboardStats(), listBookings()])
      .then(([dashboard, bookingList]) => {
        setStats(dashboard);
        setBookings(bookingList.slice(0, 6));
        setLoadFailed(false);
      })
      .catch((err) => {
        toast.error(getErrorMessage(err, "Could not load dashboard"));
        setLoadFailed(true);
      });
  }, []);

  if (loadFailed && !stats) {
    return (
      <div>
        <div className="dashboard-welcome">
          <div>
            <span className="eyebrow">Overview</span>
            <h1>Welcome back, {user?.name?.split(" ")[0] || "there"}</h1>
            <p>Dashboard data could not be loaded right now.</p>
          </div>
        </div>
        <div className="empty">Try refreshing the page in a moment.</div>
      </div>
    );
  }
  if (!stats) {
    return <Loading label="Loading live statistics..." />;
  }

  function exportBookings() {
    const rows = [
      ["Event", "Artist", "Date", "Amount", "Status"],
      ...bookings.map((booking) => [
        booking.event?.name || booking.eventId,
        booking.artist?.stageName || booking.artist?.name || "",
        booking.bookingDate || "",
        booking.amount || 0,
        booking.status || "",
      ]),
    ];
    const csv = rows.map((row) => row.map((value) => `"${String(value).replaceAll("\"", "\"\"")}"`).join(",")).join("\n");
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8" }));
    const anchor = document.createElement("a");
    anchor.href = url;
    anchor.download = "raveos-recent-bookings.csv";
    anchor.click();
    URL.revokeObjectURL(url);
  }

  const hasData = (counts) => Object.values(counts || {}).some((count) => count > 0);
  const lineSource = stats.revenuePerMonth.length ? stats.revenuePerMonth : stats.eventsPerMonth;
  const revenuePerMonth = {
    labels: lineSource.map((item) => item.label),
    datasets: [{
      label: stats.revenuePerMonth.length ? "Revenue" : "Events",
      data: lineSource.map((item) => item.value),
      borderColor: "#111827",
      backgroundColor: "rgba(17, 24, 39, 0.08)",
      fill: true,
      tension: 0.4,
      pointBackgroundColor: "#111827",
      pointBorderColor: "#fff",
      pointRadius: 4,
    }],
  };
  const bookingStatus = {
    labels: Object.keys(stats.bookingsByStatus || {}),
    datasets: [{
      data: Object.values(stats.bookingsByStatus || {}),
      backgroundColor: ["#F59E0B", "#10B981", "#F43F5E", "#3B82F6"],
      borderWidth: 0,
    }],
  };
  const eventStatus = {
    labels: Object.keys(stats.eventsByStatus || {}),
    datasets: [{
      data: Object.values(stats.eventsByStatus || {}),
      backgroundColor: ["#3B82F6", "#10B981", "#6B7280", "#F43F5E"],
      borderWidth: 0,
    }],
  };
  const attendanceByEvent = {
    labels: (stats.attendanceByEvent || []).map((item) => item.label),
    datasets: [{
      label: "Attendance",
      data: (stats.attendanceByEvent || []).map((item) => item.value),
      backgroundColor: "#111827",
      borderRadius: 3,
    }],
  };

  const cards = [
    role !== "STAFF" && { label: "Revenue", value: money(stats.revenue), icon: "revenue", tone: "green", hint: "Confirmed and completed bookings" },
    { label: "Upcoming events", value: stats.upcomingEvents, icon: "calendar", tone: "green", hint: "Not cancelled, from today onward" },
    { label: "Bookings", value: stats.totalBookings, icon: "bookings", tone: "blue", hint: "All artist reservations" },
    { label: "Events", value: stats.totalEvents, icon: "events", tone: "purple", hint: "Planned, confirmed, and past" },
    { label: "Attendance", value: stats.attendance, icon: "attendance", tone: "orange", hint: "Typed on each event after the night" },
    { label: "Artists", value: stats.totalArtists, icon: "artists", tone: "blue", hint: "Registered performers" },
    { label: "Equipment", value: stats.totalEquipment, icon: "equipment", tone: "slate", hint: "Items in inventory" },
    role !== "STAFF" && { label: "Users", value: stats.totalUsers, icon: "users", tone: "purple", hint: "Accounts in the workspace" },
  ].filter(Boolean);

  return (
    <div>
      <div className="dashboard-welcome">
        <div>
          <span className="eyebrow">Overview</span>
          <h1>Welcome back, {user?.name?.split(" ")[0] || "there"}</h1>
          <p>Here is what is happening across your events today.</p>
        </div>
        <div className="dashboard-actions">
          <span className="date-control">
            {new Intl.DateTimeFormat("en", { day: "numeric", month: "short", year: "numeric" }).format(new Date())}
          </span>
          <button className="btn" type="button" onClick={exportBookings}>Export CSV</button>
        </div>
      </div>
      <div className="kpi-grid">
        {cards.map((card) => (
          <Kpi key={card.label} {...card} />
        ))}
      </div>

      <div className="dash-grid">
        <div className="card chart-card">
          <div className="card-head">
            <h3>{stats.revenuePerMonth.length ? "Revenue overview" : "Events per month"}</h3>
          </div>
          <div style={{ height: 260 }}>
            {lineSource.some((item) => item.value > 0) ? (
              <Line data={revenuePerMonth} options={chartOptions} />
            ) : (
              <div className="empty">{stats.revenuePerMonth.length ? "No revenue yet." : "No events in these months."}</div>
            )}
          </div>
        </div>
        <div className="card chart-card">
          <div className="card-head">
            <h3>Booking status</h3>
          </div>
          <div style={{ height: 260 }}>
            {hasData(stats.bookingsByStatus) ? (
              <Doughnut data={bookingStatus} options={doughnutOptions} />
            ) : (
              <div className="empty">No bookings yet.</div>
            )}
          </div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="card chart-card">
          <div className="card-head">
            <h3>Events by status</h3>
          </div>
          <div style={{ height: 260 }}>
            {hasData(stats.eventsByStatus) ? (
              <Doughnut data={eventStatus} options={doughnutOptions} />
            ) : (
              <div className="empty">No events yet.</div>
            )}
          </div>
        </div>
        <div className="card chart-card">
          <div className="card-head">
            <h3>Attendance by event</h3>
          </div>
          <div style={{ height: 260 }}>
            {(stats.attendanceByEvent || []).length === 0 ? (
              <div className="empty">No attendance recorded yet.</div>
            ) : (
              <Bar data={attendanceByEvent} options={barOptions} />
            )}
          </div>
        </div>
      </div>

      <div className="dash-grid">
        <div className="card panel">
          <div className="card-head">
            <h3>Recent bookings</h3>
            <Link className="link-btn" to="/bookings">View all</Link>
          </div>
          {bookings.length === 0 ? (
            <div className="empty">No bookings yet. Create an event, then add a booking.</div>
          ) : (
            <table>
              <thead>
                <tr>
                  <th>Event</th>
                  <th>Artist</th>
                  <th>Date</th>
                  <th>Amount</th>
                  <th>Status</th>
                </tr>
              </thead>
              <tbody>
                {bookings.map((booking) => (
                  <tr key={booking.id}>
                    <td>{booking.event?.name || booking.eventId}</td>
                    <td>{booking.artist?.stageName || booking.artist?.name || "—"}</td>
                    <td>{booking.bookingDate}</td>
                    <td>{money(booking.amount)}</td>
                    <td><StatusBadge value={booking.status} /></td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </div>

        <div className="card panel">
          <div className="card-head">
            <h3>Recent activity</h3>
            {(role === "ADMIN" || role === "MANAGER") && (
              <Link className="link-btn" to="/activity">Full history</Link>
            )}
          </div>
          {(stats.recentActivity || []).length === 0 ? (
            <div className="empty">No recent event or booking updates.</div>
          ) : (
            <div className="activity-list">
              {stats.recentActivity.map((item, index) => (
                <div key={`${item.type}-${item.title}-${item.at}-${index}`} className="activity-row">
                  <div>
                    <strong>{item.title}</strong>
                    <small>{item.type} · {formatWhen(item.at)}</small>
                  </div>
                  <StatusBadge value={item.status} />
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      <div className="card panel">
        <h3>Quick actions</h3>
        <div className="quick-actions">
          {(role === "STAFF"
            ? [
                { to: "/bookings", title: "New booking", text: "Assign an artist to an event" },
                { to: "/tickets", title: "Issue ticket", text: "Add a customer ticket" },
              ]
            : [
                { to: "/events", title: "Create event", text: "Plan a new night or festival" },
                { to: "/artists", title: "Add artist", text: "Register a DJ or performer" },
                { to: "/bookings", title: "New booking", text: "Confirm a commercial booking" },
                { to: "/tickets", title: "Issue ticket", text: "Sell a seat without exceeding capacity" },
                { to: "/equipment", title: "Add equipment", text: "Track gear availability" },
              ]
          ).map((action) => (
            <Link key={action.to + action.title} className="quick-action" to={action.to}>
              <div>
                <strong>{action.title}</strong>
                <small>{action.text}</small>
              </div>
              <Icon name="chevron" />
            </Link>
          ))}
        </div>
      </div>
    </div>
  );
}

function Kpi({ label, value, icon, tone, hint }) {
  return (
    <div className="card kpi">
      <div className="kpi-copy">
        <span>{label}</span>
        <strong>{value}</strong>
        <div className="kpi-trend">{hint}</div>
      </div>
      <div className={`icon-chip ${tone}`}>
        <Icon name={icon} />
      </div>
      <div className="kpi-spark" aria-hidden="true">
        {[10, 18, 14, 24, 19, 29].map((height, index) => <i key={index} style={{ height }} />)}
      </div>
    </div>
  );
}
