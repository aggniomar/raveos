import api from "./api.js";

export function listEquipment(params) {
  return api.get("/equipment", { params }).then((res) => res.data);
}

export function getEquipment(id) {
  return api.get(`/equipment/${id}`).then((res) => res.data);
}

export function createEquipment(payload) {
  return api.post("/equipment", payload).then((res) => res.data);
}

export function updateEquipment(id, payload) {
  return api.put(`/equipment/${id}`, payload).then((res) => res.data);
}

export function deleteEquipment(id) {
  return api.delete(`/equipment/${id}`);
}
