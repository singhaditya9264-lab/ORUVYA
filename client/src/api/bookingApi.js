import API from "./axios";

export const createBooking = (data) => API.post("/bookings", data);
export const getMyBookings = () => API.get("/bookings/mine");
export const getVendorBookings = (params) => API.get("/bookings/vendor", { params });
export const updateBookingStatus = (id, status) => API.patch(`/bookings/${id}/status`, { status });
