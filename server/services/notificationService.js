import Notification from "../models/Notification.js";
import User from "../models/User.js";
import Booking from "../models/Booking.js";
import { emitToUser } from "../socket.js";
import { sendBookingTemplate } from "./whatsappService.js";

// Saves an in-app notification and pushes it live over Socket.IO.
export const notifyUser = async (userId, { type, title, body = "", data = {} }) => {
  const notification = await Notification.create({ user: userId, type, title, body, data });
  emitToUser(String(userId), "notification", notification.toObject());
  return notification;
};

const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });

// New booking -> in-app notification + WhatsApp message to the vendor.
export const notifyVendorOfBooking = async (booking, vendor) => {
  const [inApp, wa] = await Promise.allSettled([
    notifyUser(vendor.owner, {
      type: "booking_new",
      title: "New booking request",
      body: `${booking.customerName} requested ${booking.packageName} on ${fmtDate(booking.eventDate)} (${booking.eventLocation})`,
      data: { bookingId: String(booking._id) },
    }),
    sendBookingTemplate({
      to: vendor.whatsappNumber || vendor.phone,
      vendorName: vendor.businessName,
      customerName: booking.customerName,
      service: booking.packageName,
      date: fmtDate(booking.eventDate),
      location: booking.eventLocation,
    }),
  ]);

  if (inApp.status === "rejected") console.error("In-app notification failed:", inApp.reason);
  const result = wa.status === "fulfilled" ? wa.value : { status: "failed", error: String(wa.reason) };
  await Booking.updateOne({ _id: booking._id }, { whatsapp: { status: result.status, error: result.error || "" } });
};

export const notifyCustomerOfStatus = async (booking, vendor) => {
  const verb = { confirmed: "confirmed", rejected: "declined", completed: "marked completed", cancelled: "cancelled" }[booking.status];
  if (!verb) return;
  await notifyUser(booking.customer, {
    type: "booking_update",
    title: `Booking ${verb}`,
    body: `${vendor.businessName} ${verb} your ${booking.packageName} booking for ${fmtDate(booking.eventDate)}`,
    data: { bookingId: String(booking._id) },
  });
};

export const notifyVendorOfCancellation = async (booking, vendor) =>
  notifyUser(vendor.owner, {
    type: "booking_update",
    title: "Booking cancelled",
    body: `${booking.customerName} cancelled ${booking.packageName} on ${fmtDate(booking.eventDate)}`,
    data: { bookingId: String(booking._id) },
  });

export const notifyAdmins = async (payload) => {
  const admins = await User.find({ role: "admin", isActive: true }).select("_id");
  await Promise.allSettled(admins.map((a) => notifyUser(a._id, payload)));
};

export const notifyVendorOfStatus = async (vendor) => {
  const messages = {
    approved: "Your profile is approved and now visible to customers.",
    rejected: "Your profile was not approved. Please update your details or contact support.",
    suspended: "Your profile has been suspended. Contact support for details.",
  };
  if (!messages[vendor.status]) return;
  await notifyUser(vendor.owner, {
    type: "vendor_status",
    title: `Profile ${vendor.status}`,
    body: messages[vendor.status],
  });
};

