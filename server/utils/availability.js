import Booking from "../models/Booking.js";

export const isDateAvailable = async (vendor, day) => {
  const blocked = vendor.blockedDates.some((d) => d.getTime() === day.getTime());
  if (blocked) return false;
  const taken = await Booking.exists({ vendor: vendor._id, eventDate: day, status: "confirmed" });
  return !taken;
};
