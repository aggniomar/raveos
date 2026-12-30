import { useEffect } from "react";
import Loading from "../../components/Loading.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Pager from "../../components/Pager.jsx";
import { listActivities } from "../../services/activityService.js";
import { usePagedList } from "../../utils/usePagedList.js";

export default function Activity() {
  const list = usePagedList(listActivities, "Could not load activity history");
  const { items, loading } = list;

  useEffect(() => {
    list.load();
  }, []);

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Activity history</h1>
          <p className="subtitle">Recent actions recorded for administrators and managers.</p>
        </div>
      </div>
      {loading ? <Loading /> : items.length === 0 ? (
        <div className="empty">No activity yet. Create or update an event, artist, or booking.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>When</th>
                <th>User</th>
                <th>Role</th>
                <th>Type</th>
                <th>Action</th>
                <th>Details</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>{item.createdAt ? new Date(item.createdAt).toLocaleString() : "—"}</td>
                  <td>{item.actorName || "System"}</td>
                  <td><StatusBadge value={item.actorRole} /></td>
                  <td>{item.type}</td>
                  <td><StatusBadge value={item.action} /></td>
                  <td>{item.title}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {!loading && <Pager list={list} />}
    </div>
  );
}
