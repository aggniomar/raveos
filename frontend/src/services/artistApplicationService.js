import api from "./api.js";

export function submitArtistApplication(payload) {
  return api.post("/artist-applications", payload).then((res) => res.data);
}

export function listMyArtistApplications() {
  return api.get("/artist-applications/mine").then((res) => res.data);
}

export function listArtistApplications(status) {
  return api.get("/artist-applications", { params: status ? { status } : {} }).then((res) => res.data);
}

export function approveArtistApplication(id, message = "") {
  return api.post(`/artist-applications/${id}/approve`, { message }).then((res) => res.data);
}

export function declineArtistApplication(id, message = "") {
  return api.post(`/artist-applications/${id}/decline`, { message }).then((res) => res.data);
}

export function getMyArtistProfile() {
  return api.get("/artists/me").then((res) => res.data);
}

export function createMyArtistProfile(payload) {
  return api.post("/artists/me", payload).then((res) => res.data);
}

export function updateMyArtistProfile(payload) {
  return api.put("/artists/me", payload).then((res) => res.data);
}

export function deleteMyArtistProfile() {
  return api.delete("/artists/me");
}
