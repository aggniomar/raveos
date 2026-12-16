import api from "./api.js";

export function listEvents(params) {
  return api.get("/events", { params }).then((res) => res.data);
}

export function getEvent(id) {
  return api.get(`/events/${id}`).then((res) => res.data);
}

export function createEvent(payload) {
  return api.post("/events", payload).then((res) => res.data);
}

export function updateEvent(id, payload) {
  return api.put(`/events/${id}`, payload).then((res) => res.data);
}

export function cancelEvent(id) {
  return api.post(`/events/${id}/cancel`).then((res) => res.data);
}

export function deleteEvent(id) {
  return api.delete(`/events/${id}`);
}
