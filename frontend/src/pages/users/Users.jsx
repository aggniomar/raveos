import { useEffect, useState } from "react";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { createUser, deleteUser, listUsers, updateUser } from "../../services/userService.js";
import { getErrorMessage } from "../../services/api.js";

const DAY = 24 * 60 * 60 * 1000;
const DATE = new Intl.DateTimeFormat("en-GB", { dateStyle: "long", timeZone: "Africa/Casablanca" });

/** The privacy policy promises deletion within 30 days of the request. */
function deletionLimit(user) {
  return new Date(new Date(user.deletionRequestedAt).getTime() + 30 * DAY);
}

/** Deletion requests first, the most urgent at the top. The others keep their order. */
function byUrgency(a, b) {
  if (a.deletionRequestedAt && b.deletionRequestedAt) {
    return deletionLimit(a) - deletionLimit(b);
  }
  return Boolean(b.deletionRequestedAt) - Boolean(a.deletionRequestedAt);
}

const emptyUser = { name: "", email: "", password: "", role: "STAFF", active: true };

export default function Users() {
  const toast = useToast();
  const [users, setUsers] = useState([]);
  const [query, setQuery] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const { register, handleSubmit, reset } = useForm({ defaultValues: emptyUser });

  async function refresh(q = query) {
    setLoading(true);
    try {
      setUsers((await listUsers(q)).sort(byUrgency));
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load users"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    refresh("");
  }, []);

  function openCreate() {
    setEditing("new");
    reset(emptyUser);
  }

  function openEdit(user) {
    setEditing(user);
    reset({ ...user, password: "" });
  }

  async function onSubmit(values) {
    try {
      if (editing === "new") {
        await createUser({ ...values, active: values.active === true || values.active === "true" });
        toast.success("User added successfully.");
      } else {
        const payload = { ...values, active: values.active === true || values.active === "true" };
        if (!payload.password) {
          delete payload.password;
        }
        await updateUser(editing.id, payload);
        toast.success("User updated successfully.");
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save user"));
    }
  }

  async function onDelete(user) {
    const prompt = user.deletionRequestedAt
      ? `Fulfill ${user.name}'s deletion request? Their account, artist profile and picture will be deleted, and their tickets and requests anonymized. This cannot be undone.`
      : `Delete ${user.name}? Their artist profile and picture will be deleted too, and their tickets and requests anonymized. This cannot be undone.`;
    const confirmed = await toast.confirm(prompt, { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await deleteUser(user.id);
      toast.success("User deleted successfully.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete user"));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Users</h1>
          <p className="subtitle">Administrator-only account management.</p>
        </div>
        <button className="btn" type="button" onClick={openCreate}>New user</button>
      </div>
      <div className="toolbar">
        <input placeholder="Search name or email" value={query} onChange={(e) => setQuery(e.target.value)} />
        <button className="btn secondary" type="button" onClick={() => refresh(query)}>Search</button>
      </div>
      {loading ? <Loading /> : users.length === 0 ? (
        <div className="empty">No users found.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Email</th>
                <th>Role</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {users.map((user) => (
                <tr key={user.id}>
                  <td>{user.name}</td>
                  <td>{user.email}</td>
                  <td><StatusBadge value={user.role} /></td>
                  <td>
                    {user.deletionRequestedAt
                      ? (
                        <>
                          <StatusBadge value="DELETION_REQUESTED" />
                          <small className="field-help">
                            {deletionLimit(user) < new Date() ? "Overdue since " : "Delete before "}
                            {DATE.format(deletionLimit(user))}
                          </small>
                        </>
                      )
                      : user.pendingApproval
                      ? <StatusBadge value="PENDING" />
                      : user.active ? "Active" : "Inactive"}
                  </td>
                  <td className="row-actions">
                    <button className="btn secondary" type="button" onClick={() => openEdit(user)}>Edit</button>
                    <button className="btn danger" type="button" onClick={() => onDelete(user)}>
                      {user.deletionRequestedAt ? "Fulfill request" : "Delete"}
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal title={editing === "new" ? "Create user" : "Edit user"} onClose={() => setEditing(null)}>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field"><label>Name</label><input {...register("name", { required: true })} /></div>
            <div className="field"><label>Email</label><input type="email" {...register("email", { required: true })} /></div>
            <div className="field">
              <label>{editing === "new" ? "Password" : "Reset password"}</label>
              <input type="password" autoComplete="new-password" {...register("password", { required: editing === "new" })} />
              {editing !== "new" && <small className="field-help">Leave empty to keep it. A new one signs the person out.</small>}
            </div>
            <div className="field">
              <label>Role</label>
              <select {...register("role")}>
                <option value="ADMIN">ADMIN</option>
                <option value="MANAGER">MANAGER</option>
                <option value="STAFF">STAFF</option>
                <option value="ARTIST">ARTIST</option>
                <option value="USER">USER</option>
              </select>
            </div>
            <div className="field">
              <label>Active</label>
              <select {...register("active")}>
                <option value="true">Active</option>
                <option value="false">Inactive</option>
              </select>
            </div>
            <div className="full"><button className="btn" type="submit">Save</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
