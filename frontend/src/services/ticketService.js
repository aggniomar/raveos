import api from "./api.js";

export function listTickets(params) {
  return api.get("/tickets", { params }).then((res) => res.data);
}

export function getTicketStats() {
  return api.get("/tickets/stats").then((res) => res.data);
}

export function getTicket(id) {
  return api.get(`/tickets/${id}`).then((res) => res.data);
}

export function createTicket(payload) {
  return api.post("/tickets", payload).then((res) => res.data);
}

export function bookPublicTicket(payload) {
  return api.post("/tickets/public", payload).then((res) => res.data);
}

export function updateTicket(id, payload) {
  return api.put(`/tickets/${id}`, payload).then((res) => res.data);
}

export function cancelTicket(id) {
  return api.delete(`/tickets/${id}`).then((res) => res.data);
}
