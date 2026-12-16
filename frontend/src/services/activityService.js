import api from "./api.js";

export function listActivities() {
  return api.get("/activities").then((res) => res.data);
}
