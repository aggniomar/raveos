import { useEffect } from "react";
import { useLanguage } from "../../context/LanguageContext.jsx";
import ListState from "../../components/office/ListState.jsx";
import Pager from "../../components/office/Pager.jsx";
import Status from "../../components/office/Status.jsx";
import { listActivities } from "../../services/activityService.js";
import { usePagedList } from "../../utils/usePagedList.js";

export default function Activity() {
  const { t, label, serverText, formatMoment } = useLanguage();
  const list = usePagedList(listActivities);
  // The server writes "System" when nobody was signed in.
  const person = (item) => (item.actorRole === "SYSTEM" ? null : item.actorName);

  useEffect(() => {
    list.load();
  }, []);

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.activity")}</h1>
      </header>
      <ListState
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty={list.items.length === 0 && t("officeActivity.none")}
      >
        <table className="rows">
          <thead>
            <tr>
              <th>{t("officeActivity.what")}</th>
              <th>{t("officeActivity.who")}</th>
              <th>{t("officeActivity.action")}</th>
              <th>{t("officeActivity.when")}</th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((item) => (
              <tr key={item.id}>
                <td className="row-title">
                  <strong>{serverText(item.title)}</strong>
                  <small>{label("activityType", item.type)}</small>
                </td>
                <td className="row-long" data-label={t("officeActivity.who")}>
                  <span>
                    {person(item) || t("officeActivity.system")}
                    {person(item) && <small>{label("roles", item.actorRole)}</small>}
                  </span>
                </td>
                <td data-label={t("officeActivity.action")}><Status of="activityAction" value={item.action} strong={false} /></td>
                <td data-label={t("officeActivity.when")}>{item.createdAt ? formatMoment(item.createdAt) : "—"}</td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager list={list} />
      </ListState>
    </div>
  );
}
