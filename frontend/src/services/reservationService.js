import api from "./api.js";

const RECEIPT = "raveos_reservation";

export function createReservation(payload) {
  return api.post("/reservations", payload).then((res) => res.data);
}

export function listReservations(params) {
  return api.get("/reservations", { params }).then((res) => res.data);
}

export function confirmReservation(id) {
  return api.post(`/reservations/${id}/confirm`).then((res) => res.data);
}

export function cancelReservation(id) {
  return api.post(`/reservations/${id}/cancel`).then((res) => res.data);
}

export function admitReservation(id, people, alreadyAdmitted) {
  return api.post(`/reservations/${id}/admit`, { people, alreadyAdmitted }).then((res) => res.data);
}

/** Kept in this browser tab only: nobody can look up a reservation by its reference. */
export function keepReceipt(receipt) {
  sessionStorage.setItem(RECEIPT, JSON.stringify(receipt));
}

export function lastReceipt() {
  try {
    return JSON.parse(sessionStorage.getItem(RECEIPT));
  } catch {
    return null;
  }
}
