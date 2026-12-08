import API from "./axios";

export const getVendors = (params) => API.get("/vendors", { params });
export const getVendorById = (id) => API.get(`/vendors/${id}`);
export const checkAvailability = (id, date) => API.get(`/vendors/${id}/availability`, { params: { date } });

// Logged-in vendor managing their own profile
export const getMyVendor = () => API.get("/vendor/me");
export const updateMyVendor = (data) => API.put("/vendor/me", data);
export const uploadVendorImages = (files) => {
  const form = new FormData();
  files.forEach((f) => form.append("images", f));
  return API.post("/vendor/images", form);
};
export const deleteVendorImage = (publicId) => API.delete("/vendor/images", { params: { publicId } });
export const addPackage = (data) => API.post("/vendor/packages", data);
export const updatePackage = (id, data) => API.put(`/vendor/packages/${id}`, data);
export const deletePackage = (id) => API.delete(`/vendor/packages/${id}`);
export const setBlockedDates = (dates) => API.put("/vendor/blocked-dates", { dates });
