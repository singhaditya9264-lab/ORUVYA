import axios from "axios";
import { auth } from "../lib/firebase";

const API = axios.create({
  baseURL: import.meta.env.VITE_API_URL || "http://localhost:5000/api",
});

// Attach a fresh Firebase ID token to every request (Firebase refreshes it automatically).
API.interceptors.request.use(async (config) => {
  const user = auth?.currentUser;
  if (user) config.headers.Authorization = `Bearer ${await user.getIdToken()}`;
  return config;
});

export default API;
