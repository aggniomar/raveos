import api from "./api.js";

export function listActivities(params) {
  return api.get("/activities", { params }).then((res) => res.data);
}
