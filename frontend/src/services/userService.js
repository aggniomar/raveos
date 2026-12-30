import api from "./api.js";

export function listUsers(q) {
  return api.get("/users", { params: { q } }).then((res) => res.data);
}

export function getUser(id) {
  return api.get(`/users/${id}`).then((res) => res.data);
}

export function createUser(payload) {
  return api.post("/users", payload).then((res) => res.data);
}

export function updateUser(id, payload) {
  return api.put(`/users/${id}`, payload).then((res) => res.data);
}

export function deleteUser(id) {
  return api.delete(`/users/${id}`);
}

export function updateMyProfile(payload) {
  return api.put("/me/profile", payload).then((res) => res.data);
}

export function changeMyPassword(payload) {
  return api.post("/me/password", payload).then((res) => res.data);
}

export function exportMyData() {
  return api.get("/me/export").then((res) => res.data);
}

export function requestAccountDeletion() {
  return api.post("/me/deletion-request").then((res) => res.data);
}

export function cancelAccountDeletion() {
  return api.delete("/me/deletion-request").then((res) => res.data);
}
