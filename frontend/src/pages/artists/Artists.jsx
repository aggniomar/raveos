import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { createArtist, deleteArtist, listArtists, updateArtist } from "../../services/artistService.js";
import { getErrorMessage } from "../../services/api.js";
import ImageUpload from "../../components/ImageUpload.jsx";
import PageStats, { countBy, money, sumBy } from "../../components/PageStats.jsx";

const emptyArtist = {
  name: "",
  stageName: "",
  genre: "",
  email: "",
  phone: "",
  description: "",
  imageUrl: "",
  bookingPrice: 0,
  status: "AVAILABLE",
};

export default function Artists() {
  const { role } = useAuth();
  const toast = useToast();
  const canManage = role === "ADMIN" || role === "MANAGER";
  const [searchParams] = useSearchParams();
  const [artists, setArtists] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [selected, setSelected] = useState(null);
  const { register, handleSubmit, reset, setValue, watch } = useForm({ defaultValues: emptyArtist });

  async function refresh(nextQuery) {
    const text = typeof nextQuery === "string" ? nextQuery : query;
    setLoading(true);
    try {
      const [filtered, all] = await Promise.all([
        listArtists({ q: text || undefined, status: status || undefined }),
        listArtists(),
      ]);
      setArtists(filtered);
      setInventory(all);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load artists"));
    } finally {
      setLoading(false);
    }
  }

  useEffect(() => {
    const incoming = searchParams.get("q") || "";
    setQuery(incoming);
    refresh(incoming);
  }, [searchParams]);

  async function onSubmit(values) {
    const payload = {
      ...values,
      stageName: values.stageName || null,
      email: values.email || null,
      phone: values.phone || null,
      description: values.description || null,
      imageUrl: values.imageUrl || null,
      bookingPrice: Number(values.bookingPrice),
    };
    try {
      if (editing === "new") {
        await createArtist(payload);
        toast.success("Artist added successfully.");
      } else {
        await updateArtist(editing.id, payload);
        toast.success("Artist updated successfully.");
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save artist"));
    }
  }

  async function onDelete(artist) {
    const confirmed = await toast.confirm(`Delete ${artist.stageName || artist.name}?`, { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await deleteArtist(artist.id);
      toast.success("Artist deleted successfully.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete artist"));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Artists</h1>
          <p className="subtitle">DJs, musicians, and performers.</p>
        </div>
        {canManage && <button className="btn" type="button" onClick={() => { setEditing("new"); reset(emptyArtist); }}>New artist</button>}
      </div>
      <PageStats cards={[
        { label: "Total artists", value: inventory.length, icon: "artists", tone: "slate", hint: "Everyone on the roster" },
        { label: "Available", value: countBy(inventory, (artist) => artist.status === "AVAILABLE"), icon: "artists", tone: "green", hint: "Ready for private bookings" },
        { label: "Unavailable", value: countBy(inventory, (artist) => artist.status === "UNAVAILABLE"), icon: "artists", tone: "orange", hint: "Hidden from the public roster" },
        { label: "Roster value", value: money(sumBy(inventory, (artist) => artist.bookingPrice)), icon: "revenue", tone: "blue", hint: "Sum of listed booking prices" },
      ]} />
      <div className="toolbar">
        <input placeholder="Search artists" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="AVAILABLE">AVAILABLE</option>
          <option value="UNAVAILABLE">UNAVAILABLE</option>
        </select>
        <button className="btn secondary" type="button" onClick={() => refresh()}>Filter</button>
      </div>
      {loading ? <Loading /> : artists.length === 0 ? (
        <div className="empty">No artists found.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Stage name</th>
                <th>Genre</th>
                <th>Booking price</th>
                <th>Account</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {artists.map((artist) => (
                <tr key={artist.id}>
                  <td>{artist.name}</td>
                  <td>{artist.stageName || "—"}</td>
                  <td>{artist.genre}</td>
                  <td>€{Number(artist.bookingPrice || 0).toLocaleString()}</td>
                  <td>{artist.userId ? "Linked artist account" : "Catalog only"}</td>
                  <td><StatusBadge value={artist.status} /></td>
                  <td className="row-actions">
                    <button className="btn ghost" type="button" onClick={() => setSelected(artist)}>View</button>
                    {canManage && <button className="btn secondary" type="button" onClick={() => { setEditing(artist); reset(artist); }}>Edit</button>}
                    {canManage && <button className="btn danger" type="button" onClick={() => onDelete(artist)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {selected && (
        <Modal title={selected.stageName || selected.name} onClose={() => setSelected(null)}>
          <p>{selected.description || "No biography yet."}</p>
          <p><strong>Booking price: €{Number(selected.bookingPrice || 0).toLocaleString()}</strong></p>
          <p className="subtitle">{selected.genre} · {selected.email || "No email"} · {selected.phone || "No phone"}</p>
        </Modal>
      )}
      {editing && (
        <Modal title={editing === "new" ? "Add artist" : "Edit artist"} onClose={() => setEditing(null)}>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field"><label>Name</label><input {...register("name", { required: true })} /></div>
            <div className="field"><label>Stage name</label><input {...register("stageName")} /></div>
            <div className="field"><label>Genre</label><input {...register("genre", { required: true })} /></div>
            <div className="field">
              <label>Status</label>
              <select {...register("status")}>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="UNAVAILABLE">UNAVAILABLE</option>
              </select>
            </div>
            <div className="field"><label>Email</label><input type="email" {...register("email")} /></div>
            <div className="field"><label>Phone</label><input {...register("phone")} /></div>
            <div className="field"><label>Booking price (€)</label><input type="number" min="0" step="0.01" {...register("bookingPrice", { required: true })} /></div>
            <div className="field full">
              <label>Portrait image</label>
              <input type="hidden" {...register("imageUrl")} />
              <ImageUpload
                value={watch("imageUrl")}
                onChange={(url) => setValue("imageUrl", url, { shouldDirty: true })}
              />
            </div>
            <div className="field full"><label>Description</label><textarea {...register("description")} /></div>
            <div className="full"><button className="btn" type="submit">Save artist</button></div>
          </form>
        </Modal>
      )}
    </div>
  );
}
