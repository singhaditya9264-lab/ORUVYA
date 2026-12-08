import API from "./axios";

export const registerProfile = (data) => API.post("/auth/register", data);
export const getMe = () => API.get("/auth/me");
export const updateMe = (data) => API.patch("/auth/me", data);
