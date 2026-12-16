import api from "./api.js";

export function login(payload) {
  return api.post("/auth/login", payload).then((res) => res.data);
}

export function register(payload) {
  return api.post("/auth/register/customer", payload).then((res) => res.data);
}

export function me() {
  return api.get("/auth/me").then((res) => res.data);
}
