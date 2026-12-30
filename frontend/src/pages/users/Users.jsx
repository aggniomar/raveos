import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import { Choice, Field } from "../../components/Field.jsx";
import Dialog from "../../components/office/Dialog.jsx";
import Filters from "../../components/office/Filters.jsx";
import ListState from "../../components/office/ListState.jsx";
import Pager from "../../components/office/Pager.jsx";
import Status from "../../components/office/Status.jsx";
import { useLanguage } from "../../context/LanguageContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { createUser, deleteUser, listUsers, updateUser } from "../../services/userService.js";
import { clubDay } from "../../utils/clubTime.js";
import { EMAIL } from "../../utils/patterns.js";
import { useAction } from "../../utils/useAction.js";
import { usePagedList } from "../../utils/usePagedList.js";

const DAY = 24 * 60 * 60 * 1000;

/** The privacy policy promises deletion within 30 days of the request. */
function deletionLimit(user) {
  return new Date(new Date(user.deletionRequestedAt).getTime() + 30 * DAY);
}

const ROLES = ["ADMIN", "MANAGER", "STAFF", "ARTIST", "USER"];
const NEW_USER = { name: "", email: "", password: "", role: "STAFF", active: true };

export default function Users() {
  const { t, label } = useLanguage();
  const toast = useToast();
  const list = usePagedList(listUsers);
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState(null);
  const { run, busy, error, clear } = useAction();

  useEffect(() => {
    list.load();
  }, []);

  function search() {
    clear();
    list.load({ q: query.trim() || undefined });
  }

  function edit(user) {
    clear();
    setEditing(user);
  }

  async function save(values) {
    const user = { ...values };
    const isNew = editing === "new";
    if (!isNew && !user.password) {
      delete user.password;
    }
    const saved = await run(
      () => (isNew ? createUser(user) : updateUser(editing.id, user)),
      t(isNew ? "officeUsers.added" : "officeUsers.saved"),
      t("officeUsers.saveError"),
    );
    if (saved) {
      setEditing(null);
      await list.reload();
    }
  }

  async function askToDelete(user) {
    const question = user.deletionRequestedAt ? "officeUsers.fulfilConfirm" : "officeUsers.deleteConfirm";
    const sure = await toast.confirm(t(question, { name: user.name }), {
      confirmLabel: t("officeUsers.deleteAction"),
      cancelLabel: t("office.keep"),
    });
    if (sure && await run(() => deleteUser(user.id), t("officeUsers.deleted"), t("officeUsers.deleteError"))) {
      setEditing(null);
      await list.reload();
    }
  }

  return (
    <div className="office-page">
      <header className="office-head">
        <h1>{t("office.users")}</h1>
        <button className="button button-main" type="button" onClick={() => edit("new")}>{t("officeUsers.new")}</button>
      </header>
      <Filters query={query} onQuery={setQuery} onSearch={search} placeholder={t("officeUsers.searchExample")} />
      {error && !editing && <p className="form-message" role="alert">{error}</p>}
      <ListState
        loading={list.loading}
        error={list.error}
        onRetry={list.reload}
        empty={list.items.length === 0 && t("officeUsers.none")}
      >
        <table className="rows">
          <thead>
            <tr>
              <th>{t("office.name")}</th>
              <th>{t("officeUsers.role")}</th>
              <th>{t("officeUsers.account")}</th>
              <th><span className="for-readers">{t("office.actions")}</span></th>
            </tr>
          </thead>
          <tbody>
            {list.items.map((user) => (
              <tr key={user.id}>
                <td className="row-title">
                  <strong>{user.name}</strong>
                  <small>{user.email}</small>
                </td>
                <td data-label={t("officeUsers.role")}>{label("roles", user.role)}</td>
                <td data-label={t("officeUsers.account")}><AccountState user={user} /></td>
                <td className="row-actions">
                  <button className="text-link" type="button" onClick={() => edit(user)}>{t("office.edit")}</button>
                  <button className="text-link" type="button" disabled={busy} onClick={() => askToDelete(user)}>
                    {t(user.deletionRequestedAt ? "officeUsers.fulfil" : "office.delete")}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <Pager list={list} />
      </ListState>
      {editing && (
        <UserForm
          user={editing}
          busy={busy}
          error={error}
          onSave={save}
          onDelete={() => askToDelete(editing)}
          onClose={() => edit(null)}
        />
      )}
    </div>
  );
}

function AccountState({ user }) {
  const { t, formatDay } = useLanguage();
  if (user.deletionRequestedAt) {
    const limit = deletionLimit(user);
    return (
      <span>
        <span className="status status-strong">{t("officeUsers.deletionAsked")}</span>
        <small>
          {t(limit < new Date() ? "officeUsers.overdueSince" : "officeUsers.deleteBefore", { date: formatDay(clubDay(limit)) })}
        </small>
      </span>
    );
  }
  if (user.pendingApproval) {
    return <span className="status status-strong">{t("officeUsers.waiting")}</span>;
  }
  return <Status of="accountState" value={user.active ? "ACTIVE" : "INACTIVE"} />;
}

function UserForm({ user, busy, error, onSave, onDelete, onClose }) {
  const { t, label } = useLanguage();
  const isNew = user === "new";
  const { register, handleSubmit, formState: { errors } } = useForm({
    defaultValues: isNew ? NEW_USER : { ...user, password: "" },
  });

  return (
    <Dialog title={t(isNew ? "officeUsers.new" : "officeUsers.edit")} onClose={onClose}>
      <form className="form" noValidate onSubmit={handleSubmit(onSave)}>
        <Field
          id="user-name"
          label={t("office.name")}
          maxLength={80}
          error={errors.name && t("office.nameError")}
          {...register("name", { required: true, minLength: 2 })}
        />
        <Field
          id="user-email"
          type="email"
          label={t("office.email")}
          error={errors.email && t("office.emailError")}
          {...register("email", { required: true, pattern: EMAIL })}
        />
        <Field
          id="user-password"
          type="password"
          autoComplete="new-password"
          label={t(isNew ? "officeUsers.password" : "officeUsers.newPassword")}
          help={isNew ? undefined : t("officeUsers.passwordKeep")}
          error={errors.password && t("officeUsers.passwordError")}
          {...register("password", { required: isNew, minLength: 8, maxLength: 72 })}
        />
        <Field
          id="user-role"
          as="select"
          label={t("officeUsers.role")}
          {...register("role")}
        >
          {ROLES.map((value) => (
            <option key={value} value={value}>{label("roles", value)}</option>
          ))}
        </Field>
        <Choice id="user-active" {...register("active")}>{t("officeUsers.activeLabel")}</Choice>
        {error && <p className="form-message" role="alert">{error}</p>}
        <div className="actions">
          <button className="button button-main" type="submit" disabled={busy}>{t("officeUsers.save")}</button>
          {!isNew && (
            <button className="button" type="button" disabled={busy} onClick={onDelete}>{t("officeUsers.deleteAction")}</button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
