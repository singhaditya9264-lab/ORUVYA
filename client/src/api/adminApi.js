import API from "./axios";

export const getStats = () => API.get("/admin/stats");
export const getAdminVendors = (status) => API.get("/admin/vendors", { params: status ? { status } : {} });
export const updateAdminVendor = (id, data) => API.patch(`/admin/vendors/${id}`, data);
export const getAdminUsers = (role) => API.get("/admin/users", { params: role ? { role } : {} });
export const updateAdminUser = (id, data) => API.patch(`/admin/users/${id}`, data);
export const getAdminBookings = (status) => API.get("/admin/bookings", { params: status ? { status } : {} });
