// Booking ke rules ek jagah. Agent isi ko use karta hai.
// NOTE: bookingController.js mein bhi yahi rules hain. Baad mein controller ko in functions
// par shift kar dena, taaki rules do jagah alag na ho jayein.
import mongoose from "mongoose";
import { z } from "zod";
import Booking from "../models/Booking.js";
import Vendor from "../models/Vendor.js";
import { toUtcDay, todayUtc } from "../utils/validate.js";
import { isDateAvailable } from "../utils/availability.js";
import {
  notifyVendorOfBooking,
  notifyCustomerOfStatus,
  notifyVendorOfCancellation,
} from "./notificationService.js";

const fail = (status, message) => ({ ok: false, status, message });
const firstIssue = (error) => {
  const issue = error.issues[0];
  const field = issue.path.join(".");
  return field ? `${field}: ${issue.message}` : issue.message;
};

/* ---------------- Create booking ---------------- */

const bookingSchema = z.object({
  vendorId: z.string().refine(mongoose.isValidObjectId, "Invalid vendor"),
  packageId: z.string().refine(mongoose.isValidObjectId, "Invalid package"),
  eventDate: z.string(),
  eventLocation: z.string().trim().min(2).max(200),
  customerName: z.string().trim().min(2).max(80).optional(),
  customerPhone: z.string().trim().min(8).max(20).optional(),
  notes: z.string().trim().max(1000).optional().default(""),
});

// Sab checks, bina kuch save kiye. Propose aur confirm dono baar chalta hai.
export const checkBookingRequest = async (user, input) => {
  if (user.role !== "customer") return fail(403, "Only customers can book vendors");

  const parsed = bookingSchema.safeParse(input);
  if (!parsed.success) return fail(400, firstIssue(parsed.error));
  const data = parsed.data;

  const day = toUtcDay(data.eventDate);
  if (!day || day < todayUtc()) return fail(400, "Choose a valid future date (YYYY-MM-DD)");

  const vendor = await Vendor.findOne({ _id: data.vendorId, status: "approved" });
  if (!vendor) return fail(404, "Vendor not found");
  if (String(vendor.owner) === String(user._id)) return fail(400, "You cannot book your own service");

  const pkg = vendor.packages.id(data.packageId);
  if (!pkg) return fail(404, "Package not found for this vendor");

  if (!(await isDateAvailable(vendor, day))) return fail(409, "The vendor is not available on this date");

  const duplicate = await Booking.exists({
    customer: user._id,
    vendor: vendor._id,
    eventDate: day,
    status: { $in: ["pending", "confirmed"] },
  });
  if (duplicate) return fail(409, "You already have a booking with this vendor on that date");

  const customerPhone = data.customerPhone || user.phone;
  if (!customerPhone) return fail(400, "A contact phone number is needed for the booking");

  return { ok: true, vendor, pkg, day, data, customerPhone };
};

export const createBookingFromRequest = async (user, input) => {
  const check = await checkBookingRequest(user, input);
  if (!check.ok) return check;
  const { vendor, pkg, day, data, customerPhone } = check;

  const booking = await Booking.create({
    customer: user._id,
    vendor: vendor._id,
    packageName: pkg.name,
    packagePrice: pkg.price,
    customerName: data.customerName || user.name,
    customerPhone,
    eventDate: day,
    eventLocation: data.eventLocation,
    notes: data.notes,
  });

  await notifyVendorOfBooking(booking, vendor).catch((e) => console.error("Notify failed:", e.message));
  return { ok: true, booking, vendor };
};

/* ---------------- Booking status ---------------- */

const VENDOR_TRANSITIONS = { pending: ["confirmed", "rejected"], confirmed: ["completed", "cancelled"] };
const CUSTOMER_TRANSITIONS = { pending: ["cancelled"], confirmed: ["cancelled"] };

export const checkStatusChange = async (user, bookingId, status) => {
  if (!mongoose.isValidObjectId(bookingId)) return fail(400, "Invalid booking id");
  const booking = await Booking.findById(bookingId);
  if (!booking) return fail(404, "Booking not found");
  const vendor = await Vendor.findById(booking.vendor);

  const isCustomer = String(booking.customer) === String(user._id);
  const isVendor = Boolean(vendor) && String(vendor.owner) === String(user._id);
  if (!isCustomer && !isVendor) return fail(403, "Not your booking");

  const allowed = (isVendor ? VENDOR_TRANSITIONS : CUSTOMER_TRANSITIONS)[booking.status] || [];
  if (!allowed.includes(status)) return fail(400, `Cannot change a ${booking.status} booking to ${status}`);
  if (status === "completed" && booking.eventDate > new Date()) {
    return fail(400, "A booking can be marked completed only after the event date");
  }
  if (status === "confirmed") {
    const clash = await Booking.exists({
      vendor: booking.vendor,
      eventDate: booking.eventDate,
      status: "confirmed",
      _id: { $ne: booking._id },
    });
    if (clash) return fail(409, "You already have a confirmed booking on that date");
  }
  return { ok: true, booking, vendor, isVendor };
};

export const changeBookingStatus = async (user, bookingId, status) => {
  const check = await checkStatusChange(user, bookingId, status);
  if (!check.ok) return check;
  const { booking, vendor, isVendor } = check;

  booking.status = status;
  try {
    await booking.save();
  } catch (err) {
    if (err.code === 11000) return fail(409, "You already have a confirmed booking on that date");
    throw err;
  }

  const notify = isVendor ? notifyCustomerOfStatus(booking, vendor) : notifyVendorOfCancellation(booking, vendor);
  notify.catch((e) => console.error("Notify failed:", e.message));
  return { ok: true, booking, vendor };
};

/* ---------------- Vendor unavailable dates ---------------- */

export const applyBlockedDates = async (user, { add = [], remove = [] }) => {
  if (user.role !== "vendor") return fail(403, "Only vendors can change availability");
  const vendor = await Vendor.findOne({ owner: user._id });
  if (!vendor) return fail(404, "Vendor profile not found");

  const toDays = (list) => list.map(toUtcDay);
  const addDays = toDays(add);
  const removeDays = toDays(remove);
  if ([...addDays, ...removeDays].some((d) => !d)) return fail(400, "Dates must be YYYY-MM-DD");

  const today = todayUtc().getTime();
  const set = new Map(vendor.blockedDates.map((d) => [d.getTime(), d]));
  removeDays.forEach((d) => set.delete(d.getTime()));
  addDays.filter((d) => d.getTime() >= today).forEach((d) => set.set(d.getTime(), d));
  if (set.size > 366) return fail(400, "Too many blocked dates");

  vendor.blockedDates = [...set.values()].sort((a, b) => a - b);
  await vendor.save();
  return { ok: true, vendor };
};