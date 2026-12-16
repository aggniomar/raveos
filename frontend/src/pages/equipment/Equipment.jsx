import { useEffect, useState } from "react";
import { useSearchParams } from "react-router-dom";
import { useForm } from "react-hook-form";
import Modal from "../../components/Modal.jsx";
import StatusBadge from "../../components/StatusBadge.jsx";
import Loading from "../../components/Loading.jsx";
import { useAuth } from "../../context/AuthContext.jsx";
import { useToast } from "../../context/ToastContext.jsx";
import { Icon } from "../../components/icons.jsx";
import { createEquipment, deleteEquipment, listEquipment, updateEquipment } from "../../services/equipmentService.js";
import { getErrorMessage } from "../../services/api.js";
import { occupancyLabel } from "../../utils/equipmentAvailability.js";
import ImageUpload from "../../components/ImageUpload.jsx";

function sumField(items, field) {
  return items.reduce((total, item) => total + Number(item[field] || 0), 0);
}

function stockTone(available, owned) {
  if (!owned || available <= 0) {
    return "empty";
  }
  if (available / owned <= 0.25) {
    return "low";
  }
  return "";
}

const emptyItem = {
  name: "",
  category: "",
  quantity: 1,
  availableQuantity: 1,
  status: "AVAILABLE",
  description: "",
  imageUrl: "",
};

export default function Equipment() {
  const { role } = useAuth();
  const toast = useToast();
  const canManage = role === "ADMIN" || role === "MANAGER";
  const [searchParams] = useSearchParams();
  const [items, setItems] = useState([]);
  const [inventory, setInventory] = useState([]);
  const [query, setQuery] = useState(searchParams.get("q") || "");
  const [status, setStatus] = useState("");
  const [loading, setLoading] = useState(true);
  const [editing, setEditing] = useState(null);
  const [preview, setPreview] = useState(null);
  const { register, handleSubmit, reset, setValue, watch } = useForm({ defaultValues: emptyItem });

  const ownedUnits = sumField(inventory, "quantity");
  const availableUnits = sumField(inventory, "availableQuantity");
  const assignedUnits = Math.max(0, ownedUnits - availableUnits);

  async function refresh(nextQuery) {
    const text = typeof nextQuery === "string" ? nextQuery : query;
    setLoading(true);
    try {
      const [filtered, all] = await Promise.all([
        listEquipment({ q: text || undefined, status: status || undefined }),
        listEquipment(),
      ]);
      setItems(filtered);
      setInventory(all);
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not load equipment"));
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
      quantity: Number(values.quantity),
      availableQuantity: Number(values.availableQuantity),
    };
    try {
      if (editing === "new") {
        await createEquipment(payload);
        toast.success("Equipment added successfully.");
      } else {
        await updateEquipment(editing.id, payload);
        toast.success("Equipment updated successfully.");
      }
      setEditing(null);
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not save equipment"));
    }
  }

  async function onDelete(item) {
    const confirmed = await toast.confirm(`Delete ${item.name}?`, { danger: true });
    if (!confirmed) {
      return;
    }
    try {
      await deleteEquipment(item.id);
      toast.success("Equipment deleted successfully.");
      await refresh();
    } catch (err) {
      toast.error(getErrorMessage(err, "Could not delete equipment"));
    }
  }

  return (
    <div>
      <div className="page-header">
        <div>
          <h1 className="page-title">Equipment</h1>
          <p className="subtitle">Controllers, speakers, lights, and stage gear.</p>
        </div>
        {canManage && <button className="btn" type="button" onClick={() => { setEditing("new"); reset(emptyItem); }}>Add equipment</button>}
      </div>
      <div className="kpi-grid">
        <div className="card kpi">
          <div className="kpi-copy">
            <span>Total owned</span>
            <strong>{ownedUnits}</strong>
            <div className="kpi-trend">{inventory.length} types in inventory</div>
          </div>
          <div className="icon-chip slate"><Icon name="equipment" /></div>
        </div>
        <div className="card kpi">
          <div className="kpi-copy">
            <span>Available now</span>
            <strong>{availableUnits}</strong>
            <div className="kpi-trend">Units ready to assign</div>
          </div>
          <div className="icon-chip green"><Icon name="equipment" /></div>
        </div>
        <div className="card kpi">
          <div className="kpi-copy">
            <span>In use / reserved</span>
            <strong>{assignedUnits}</strong>
            <div className="kpi-trend">Owned minus available</div>
          </div>
          <div className="icon-chip orange"><Icon name="equipment" /></div>
        </div>
        <div className="card kpi">
          <div className="kpi-copy">
            <span>Types</span>
            <strong>{inventory.length}</strong>
            <div className="kpi-trend">Distinct equipment listings</div>
          </div>
          <div className="icon-chip blue"><Icon name="equipment" /></div>
        </div>
      </div>
      <div className="toolbar">
        <input placeholder="Search equipment" value={query} onChange={(e) => setQuery(e.target.value)} />
        <select value={status} onChange={(e) => setStatus(e.target.value)}>
          <option value="">All statuses</option>
          <option value="AVAILABLE">AVAILABLE</option>
          <option value="IN_USE">IN_USE</option>
          <option value="MAINTENANCE">MAINTENANCE</option>
        </select>
        <button className="btn secondary" type="button" onClick={() => refresh()}>Filter</button>
      </div>
      {loading ? <Loading /> : items.length === 0 ? (
        <div className="empty">No equipment found.</div>
      ) : (
        <div className="table-wrap">
          <table>
            <thead>
              <tr>
                <th>Name</th>
                <th>Category</th>
                <th>Owned</th>
                <th>Left available</th>
                <th>Occupancy</th>
                <th>Status</th>
                <th></th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td>
                    <div className="equipment-name-cell">
                      {item.imageUrl ? (
                        <button
                          className="equipment-thumb"
                          type="button"
                          onClick={() => setPreview(item)}
                          aria-label={`View ${item.name} image`}
                        >
                          <img src={item.imageUrl} alt="" />
                        </button>
                      ) : (
                        <span className="equipment-thumb is-empty" aria-hidden="true" />
                      )}
                      <span>{item.name}</span>
                    </div>
                  </td>
                  <td>{item.category}</td>
                  <td>{item.quantity}</td>
                  <td>
                    <div className="stock-meter">
                      <strong>{item.availableQuantity} left</strong>
                      <span className="stock-track" aria-hidden="true">
                        <i
                          className={stockTone(item.availableQuantity, item.quantity)}
                          style={{ width: `${item.quantity ? Math.min(100, (Number(item.availableQuantity) / Number(item.quantity)) * 100) : 0}%` }}
                        />
                      </span>
                      <small>of {item.quantity} owned today</small>
                    </div>
                  </td>
                  <td>
                    {item.occupancies?.length ? (
                      <ul className="occupancy-list">
                        {item.occupancies.map((occupancy) => (
                          <li key={`${occupancy.eventId}-${occupancy.occupiedFrom}`}>
                            {occupancyLabel(occupancy)}
                          </li>
                        ))}
                      </ul>
                    ) : (
                      <span className="subtitle">No event bookings</span>
                    )}
                  </td>
                  <td><StatusBadge value={item.status} /></td>
                  <td className="row-actions">
                    {canManage && <button className="btn secondary" type="button" onClick={() => { setEditing(item); reset(item); }}>Edit</button>}
                    {canManage && <button className="btn danger" type="button" onClick={() => onDelete(item)}>Delete</button>}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}
      {editing && (
        <Modal title={editing === "new" ? "Add equipment" : "Edit equipment"} onClose={() => setEditing(null)}>
          <form className="form-grid" onSubmit={handleSubmit(onSubmit)}>
            <div className="field"><label>Name</label><input {...register("name", { required: true })} /></div>
            <div className="field"><label>Category</label><input {...register("category", { required: true })} /></div>
            <div className="field"><label>Quantity</label><input type="number" min="1" {...register("quantity", { required: true })} /></div>
            <div className="field"><label>Available</label><input type="number" min="0" {...register("availableQuantity", { required: true })} /></div>
            <div className="field">
              <label>Status</label>
              <select {...register("status")}>
                <option value="AVAILABLE">AVAILABLE</option>
                <option value="IN_USE">IN_USE</option>
                <option value="MAINTENANCE">MAINTENANCE</option>
              </select>
            </div>
            <div className="field full">
              <label>Image</label>
              <input type="hidden" {...register("imageUrl")} />
              <ImageUpload
                value={watch("imageUrl")}
                onChange={(url) => setValue("imageUrl", url, { shouldDirty: true })}
              />
            </div>
            <div className="field full"><label>Description</label><textarea {...register("description")} /></div>
            <div className="full"><button className="btn" type="submit">Save</button></div>
          </form>
        </Modal>
      )}
      {preview && (
        <div className="image-lightbox" onClick={() => setPreview(null)} role="dialog" aria-modal="true">
          <figure onClick={(event) => event.stopPropagation()}>
            <img src={preview.imageUrl} alt={preview.name} />
            <figcaption>{preview.name}</figcaption>
            <button className="btn ghost" type="button" onClick={() => setPreview(null)}>Close</button>
          </figure>
        </div>
      )}
    </div>
  );
}
