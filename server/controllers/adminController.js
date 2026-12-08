import mongoose from "mongoose";
import { z } from "zod";
import User from "../models/User.js";
import Vendor from "../models/Vendor.js";
import Booking from "../models/Booking.js";
import { VENDOR_STATUSES, BOOKING_STATUSES } from "../utils/constants.js";
import { parse } from "../utils/validate.js";
import { notifyVendorOfStatus } from "../services/notificationService.js";

export const getStats = async (req, res) => {
  const [users, vendors, pendingVendors, bookings, pendingBookings, byCategory, byStatus] = await Promise.all([
    User.countDocuments({ role: "customer" }),
    Vendor.countDocuments({ status: "approved" }),
    Vendor.countDocuments({ status: "pending" }),
    Booking.countDocuments(),
    Booking.countDocuments({ status: "pending" }),
    Vendor.aggregate([{ $match: { status: "approved" } }, { $group: { _id: "$category", count: { $sum: 1 } } }]),
    Booking.aggregate([{ $group: { _id: "$status", count: { $sum: 1 } } }]),
  ]);
  res.json({
    success: true,
    data: {
      customers: users,
      approvedVendors: vendors,
      pendingVendors,
      bookings,
      pendingBookings,
      vendorsByCategory: byCategory,
      bookingsByStatus: byStatus,
    },
  });
};

export const listVendors = async (req, res) => {
  const filter = {};
  if (VENDOR_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const data = await Vendor.find(filter).populate("owner", "name email phone isActive").sort({ createdAt: -1 });
  res.json({ success: true, count: data.length, data });
};

export const updateVendor = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id" });
  const data = parse(
    z.object({ status: z.enum(VENDOR_STATUSES).optional(), isVerified: z.boolean().optional() }),
    req.body,
    res
  );
  if (!data) return;

  const vendor = await Vendor.findById(req.params.id);
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });

  const statusChanged = data.status && data.status !== vendor.status;
  Object.assign(vendor, data);
  await vendor.save();
  if (statusChanged) notifyVendorOfStatus(vendor).catch((e) => console.error("Notify failed:", e.message));
  res.json({ success: true, data: vendor });
};

export const listUsers = async (req, res) => {
  const filter = {};
  if (["customer", "vendor", "admin"].includes(req.query.role)) filter.role = req.query.role;
  const data = await User.find(filter).sort({ createdAt: -1 }).limit(500);
  res.json({ success: true, count: data.length, data });
};

export const updateUser = async (req, res) => {
  if (!mongoose.isValidObjectId(req.params.id)) return res.status(400).json({ success: false, message: "Invalid id" });
  const data = parse(z.object({ isActive: z.boolean() }), req.body, res);
  if (!data) return;
  if (String(req.params.id) === String(req.user._id)) {
    return res.status(400).json({ success: false, message: "You cannot deactivate your own account" });
  }
  const user = await User.findByIdAndUpdate(req.params.id, data, { new: true });
  if (!user) return res.status(404).json({ success: false, message: "User not found" });
  res.json({ success: true, data: user });
};

export const listBookings = async (req, res) => {
  const filter = {};
  if (BOOKING_STATUSES.includes(req.query.status)) filter.status = req.query.status;
  const data = await Booking.find(filter)
    .populate("vendor", "businessName category city")
    .populate("customer", "name email")
    .sort({ createdAt: -1 })
    .limit(500);
  res.json({ success: true, count: data.length, data });
};
