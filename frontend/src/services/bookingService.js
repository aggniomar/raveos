import api from "./api.js";

export function listBookings(params) {
  return api.get("/bookings", { params }).then((res) => res.data);
}

export function getBooking(id) {
  return api.get(`/bookings/${id}`).then((res) => res.data);
}

export function createBooking(payload) {
  return api.post("/bookings", payload).then((res) => res.data);
}

export function updateBooking(id, payload) {
  return api.put(`/bookings/${id}`, payload).then((res) => res.data);
}

export function cancelBooking(id) {
  return api.post(`/bookings/${id}/cancel`).then((res) => res.data);
}

export function deleteBooking(id) {
  return api.delete(`/bookings/${id}`);
}
