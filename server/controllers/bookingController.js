import mongoose from "mongoose";
import { z } from "zod";
import Booking from "../models/Booking.js";
import Vendor from "../models/Vendor.js";
import { parse, toUtcDay, todayUtc } from "../utils/validate.js";
import { isDateAvailable } from "../utils/availability.js";
import {
  notifyVendorOfBooking,
  notifyCustomerOfStatus,
  notifyVendorOfCancellation,
} from "../services/notificationService.js";

const createSchema = z.object({
  vendorId: z.string().refine(mongoose.isValidObjectId, "Invalid vendor"),
  packageId: z.string().refine(mongoose.isValidObjectId, "Invalid package"),
  eventDate: z.string(),
  eventLocation: z.string().trim().min(2).max(200),
  customerName: z.string().trim().min(2).max(80).optional(),
  customerPhone: z.string().trim().min(8).max(20).optional(),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const createBooking = async (req, res) => {
  const data = parse(createSchema, req.body, res);
  if (!data) return;

  const day = toUtcDay(data.eventDate);
  if (!day || day < todayUtc()) {
    return res.status(400).json({ success: false, message: "Choose a valid future date" });
  }

  const vendor = await Vendor.findOne({ _id: data.vendorId, status: "approved" });
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
  if (String(vendor.owner) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: "You cannot book your own service" });
  }

  const pkg = vendor.packages.id(data.packageId);
  if (!pkg) return res.status(404).json({ success: false, message: "Package not found" });

  if (!(await isDateAvailable(vendor, day))) {
    return res.status(409).json({ success: false, message: "The vendor is not available on this date" });
  }

  const duplicate = await Booking.exists({
    customer: req.user._id,
    vendor: vendor._id,
    eventDate: day,
    status: { $in: ["pending", "confirmed"] },
  });
  if (duplicate) {
    return res.status(409).json({ success: false, message: "You already have a booking with this vendor on that date" });
  }

  const booking = await Booking.create({
    customer: req.user._id,
    vendor: vendor._id,
    packageName: pkg.name,
    packagePrice: pkg.price,
    customerName: data.customerName || req.user.name,
    customerPhone: data.customerPhone || req.user.phone,
    eventDate: day,
    eventLocation: data.eventLocation,
    notes: data.notes,
  });

  // In-app + WhatsApp. Awaited so WhatsApp delivery status is stored, but it never throws.
  await notifyVendorOfBooking(booking, vendor).catch((e) => console.error("Notify failed:", e.message));

  res.status(201).json({ success: true, message: "Booking request sent to the vendor", data: booking });
};

export const getMyBookings = async (req, res) => {
  const data = await Booking.find({ customer: req.user._id })
    .populate("vendor", "businessName category city images phone")
    .sort({ createdAt: -1 });
  res.json({ success: true, count: data.length, data });
};

export const getVendorBookings = async (req, res) => {
  const vendor = await Vendor.findOne({ owner: req.user._id }).select("_id");
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor profile not found" });
  const filter = { vendor: vendor._id };
  if (req.query.status) filter.status = req.query.status;
  const data = await Booking.find(filter).sort({ createdAt: -1 });
  res.json({ success: true, count: data.length, data });
};

const VENDOR_TRANSITIONS = { pending: ["confirmed", "rejected"], confirmed: ["completed", "cancelled"] };
const CUSTOMER_TRANSITIONS = { pending: ["cancelled"], confirmed: ["cancelled"] };

export const updateBookingStatus = async (req, res) => {
  const data = parse(z.object({ status: z.enum(["confirmed", "rejected", "completed", "cancelled"]) }), req.body, res);
  if (!data) return;
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid booking id" });

  const booking = await Booking.findById(req.params.id);
  if (!booking) return res.status(404).json({ success: false, message: "Booking not found" });
  const vendor = await Vendor.findById(booking.vendor);

  const isCustomer = String(booking.customer) === String(req.user._id);
  const isVendor = vendor && String(vendor.owner) === String(req.user._id);
  if (!isCustomer && !isVendor) return res.status(403).json({ success: false, message: "Not your booking" });

  const allowed = (isVendor ? VENDOR_TRANSITIONS : CUSTOMER_TRANSITIONS)[booking.status] || [];
  if (!allowed.includes(data.status)) {
    return res.status(400).json({ success: false, message: `Cannot change a ${booking.status} booking to ${data.status}` });
  }
  if (data.status === "completed" && booking.eventDate > new Date()) {
    return res.status(400).json({ success: false, message: "You can mark it completed after the event date" });
  }

  booking.status = data.status;
  try {
    await booking.save();
  } catch (err) {
    if (err.code === 11000) {
      return res.status(409).json({ success: false, message: "You already have a confirmed booking on that date" });
    }
    throw err;
  }

  const notify = isVendor ? notifyCustomerOfStatus(booking, vendor) : notifyVendorOfCancellation(booking, vendor);
  notify.catch((e) => console.error("Notify failed:", e.message));

  res.json({ success: true, data: booking });
};
