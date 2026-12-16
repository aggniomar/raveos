import api from "./api.js";

export function listArtists(params) {
  return api.get("/artists", { params }).then((res) => res.data);
}

export function getArtist(id) {
  return api.get(`/artists/${id}`).then((res) => res.data);
}

export function createArtist(payload) {
  return api.post("/artists", payload).then((res) => res.data);
}

export function updateArtist(id, payload) {
  return api.put(`/artists/${id}`, payload).then((res) => res.data);
}

export function deleteArtist(id) {
  return api.delete(`/artists/${id}`);
}
