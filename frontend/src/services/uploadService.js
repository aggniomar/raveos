import api, { getErrorMessage } from "./api.js";

export async function uploadImage(file) {
  const data = new FormData();
  data.append("file", file);
  const response = await api.post("/uploads", data);
  return response.data;
}

export { getErrorMessage };
