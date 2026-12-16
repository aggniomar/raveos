import api from "./api.js";

export function listAvailableArtists() {
  return api.get("/artists/available").then((res) => res.data);
}

export function listPublicEvents() {
  return api.get("/events/public").then((res) => res.data);
}

export function getPublicEvent(id) {
  return api.get(`/events/public/${id}`).then((res) => res.data);
}

export function createArtistBookingRequest(payload) {
  return api.post("/artist-booking-requests", payload).then((res) => res.data);
}

export function listMyArtistBookingRequests() {
  return api.get("/artist-booking-requests/mine").then((res) => res.data);
}

export function listArtistBookingInbox() {
  return api.get("/artist-booking-requests/inbox").then((res) => res.data);
}

export function markArtistRequestNotificationsRead() {
  return api.post("/artist-booking-requests/notifications/read");
}

export function listArtistBookingRequests() {
  return api.get("/artist-booking-requests").then((res) => res.data);
}

export function confirmArtistBookingRequest(id, message = "") {
  return api.post(`/artist-booking-requests/${id}/confirm`, { message }).then((res) => res.data);
}

export function declineArtistBookingRequest(id, message = "") {
  return api.post(`/artist-booking-requests/${id}/decline`, { message }).then((res) => res.data);
}

export function updateArtistBookingReply(id, message = "") {
  return api.put(`/artist-booking-requests/${id}/reply`, { message }).then((res) => res.data);
}

export function deleteArtistBookingRequest(id) {
  return api.delete(`/artist-booking-requests/${id}`);
}
