import mongoose from "mongoose";
import Vendor from "../models/Vendor.js";
import Booking from "../models/Booking.js";
import AgentAction from "../models/AgentAction.js";
import { CATEGORIES } from "../utils/constants.js";
import { escapeRegex, toUtcDay, todayUtc } from "../utils/validate.js";
import { isDateAvailable } from "../utils/availability.js";
import {
  checkBookingRequest,
  createBookingFromRequest,
  checkStatusChange,
  changeBookingStatus,
  applyBlockedDates,
} from "./bookingActions.js";

// ToolError ka message model ko dikhta hai (safe). Baaki errors model ko generic message milta hai.
export class ToolError extends Error {}

const PENDING_TTL_MS = 15 * 60 * 1000;
const DECISION_TO_STATUS = { accept: "confirmed", decline: "rejected", complete: "completed", cancel: "cancelled" };

// Third-party text (vendor bio, customer notes) ko chhota aur single-line rakho
const clip = (s, n) => String(s ?? "").replace(/\s+/g, " ").trim().slice(0, n);
// Privacy: AI ko customer ka poora naam / phone nahi bhejte, sirf pehla naam
const firstName = (n) => String(n ?? "").trim().split(/\s+/)[0];
const isoDay = (d) => new Date(d).toISOString().slice(0, 10);
const fmtDate = (d) =>
  new Date(d).toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
const rupees = (n) => `₹${Number(n).toLocaleString("en-IN")}`;
const compact = (obj) => Object.fromEntries(Object.entries(obj).filter(([, v]) => v !== undefined && v !== null && v !== ""));

const needObjectId = (value, label) => {
  if (!mongoose.isValidObjectId(value)) throw new ToolError(`${label} is not a valid id. Get it from a previous tool result.`);
  return value;
};
const needDate = (value, label = "date") => {
  const day = toUtcDay(value);
  if (!day) throw new ToolError(`${label} must be in YYYY-MM-DD format`);
  return day;
};
const unwrap = (result) => {
  if (!result.ok) throw new ToolError(result.message);
  return result;
};

const createPending = async (ctx, { type, payload, summary }) => {
  const expiresAt = new Date(Date.now() + PENDING_TTL_MS);
  const action = await AgentAction.create({ user: ctx.user._id, type, payload, summary, expiresAt });
  ctx.pending.push({ id: String(action._id), type, summary, expiresAt });
  return {
    status: "awaiting_user_confirmation",
    summary,
    note: "Nothing has been done yet. The user must tap Confirm in the app or say 'confirm'. Ask them to confirm and do NOT say it is done.",
  };
};

const vendorSummary = (v) => ({
  id: String(v._id),
  name: v.businessName,
  category: v.category,
  city: v.city,
  rating: v.rating,
  reviews: v.reviews,
  verified: v.isVerified,
  about: clip(v.description, 160),
  packages: v.packages.slice(0, 6).map((p) => ({
    id: String(p._id),
    name: p.name,
    price: p.price,
    duration: p.duration,
    features: p.features.slice(0, 4).map((f) => clip(f, 60)),
  })),
});

/* ---------------- Customer handlers ---------------- */

const searchVendors = async (_ctx, input) => {
  const filter = { status: "approved" };
  if (input.category) {
    if (!CATEGORIES.includes(input.category)) throw new ToolError(`category must be one of: ${CATEGORIES.join(", ")}`);
    filter.category = input.category;
  }
  if (input.city) filter.city = new RegExp(`^${escapeRegex(clip(input.city, 60))}$`, "i");
  if (input.query) {
    const rx = new RegExp(escapeRegex(clip(input.query, 60)), "i");
    filter.$or = [{ businessName: rx }, { description: rx }, { city: rx }];
  }
  const budget = Number(input.max_budget);
  if (Number.isFinite(budget) && budget > 0) filter.packages = { $elemMatch: { price: { $lte: budget } } };

  const limit = Math.min(Math.max(parseInt(input.limit) || 5, 1), 8);
  const vendors = await Vendor.find(filter)
    .select("businessName category city description rating reviews isVerified packages")
    .sort({ isVerified: -1, rating: -1, createdAt: -1 })
    .limit(limit);
  return { count: vendors.length, vendors: vendors.map(vendorSummary) };
};

const getVendorDetails = async (_ctx, input) => {
  const vendor = await Vendor.findOne({ _id: needObjectId(input.vendor_id, "vendor_id"), status: "approved" }).select(
    "businessName category city address description rating reviews isVerified packages images"
  );
  if (!vendor) throw new ToolError("Vendor not found");
  return { ...vendorSummary(vendor), about: clip(vendor.description, 700), address: clip(vendor.address, 120), photos: vendor.images.length };
};

const checkAvailability = async (_ctx, input) => {
  const day = needDate(input.date);
  const vendor = await Vendor.findOne({ _id: needObjectId(input.vendor_id, "vendor_id"), status: "approved" }).select("blockedDates");
  if (!vendor) throw new ToolError("Vendor not found");
  return { date: input.date, available: await isDateAvailable(vendor, day) };
};

const customerBookings = async (ctx, input) => {
  const filter = { customer: ctx.user._id };
  if (input.status) filter.status = input.status;
  const bookings = await Booking.find(filter).populate("vendor", "businessName category city").sort({ createdAt: -1 }).limit(15);
  return {
    count: bookings.length,
    bookings: bookings.map((b) => ({
      id: String(b._id),
      vendor: b.vendor?.businessName,
      category: b.vendor?.category,
      package: b.packageName,
      price: b.packagePrice,
      date: isoDay(b.eventDate),
      location: clip(b.eventLocation, 100),
      status: b.status,
    })),
  };
};

const proposeBooking = async (ctx, input) => {
  const request = compact({
    vendorId: input.vendor_id,
    packageId: input.package_id,
    eventDate: input.event_date,
    eventLocation: input.event_location,
    customerName: input.customer_name,
    customerPhone: input.customer_phone,
    notes: input.notes,
  });
  const check = unwrap(await checkBookingRequest(ctx.user, request));
  const summary = `Book ${check.pkg.name} (${rupees(check.pkg.price)}) with ${check.vendor.businessName} on ${fmtDate(check.day)} at ${check.data.eventLocation}`;
  return createPending(ctx, { type: "create_booking", payload: request, summary });
};

const proposeCancellation = async (ctx, input) => {
  const check = unwrap(await checkStatusChange(ctx.user, needObjectId(input.booking_id, "booking_id"), "cancelled"));
  const summary = `Cancel your ${check.booking.packageName} booking with ${check.vendor?.businessName ?? "the vendor"} on ${fmtDate(check.booking.eventDate)}`;
  return createPending(ctx, { type: "update_booking_status", payload: { bookingId: String(check.booking._id), status: "cancelled" }, summary });
};

/* ---------------- Vendor handlers ---------------- */

const myProfile = async (ctx) => {
  const vendor = await Vendor.findOne({ owner: ctx.user._id });
  if (!vendor) throw new ToolError("Vendor profile not found");
  const today = todayUtc().getTime();
  return {
    businessName: vendor.businessName,
    category: vendor.category,
    city: vendor.city,
    profileStatus: vendor.status,
    verified: vendor.isVerified,
    photos: vendor.images.length,
    packages: vendor.packages.map((p) => ({ name: p.name, price: p.price, duration: p.duration, features: p.features.slice(0, 6) })),
    upcomingUnavailableDates: vendor.blockedDates.filter((d) => d.getTime() >= today).slice(0, 40).map(isoDay),
  };
};

const vendorBookings = async (ctx, input) => {
  const vendor = await Vendor.findOne({ owner: ctx.user._id }).select("_id");
  if (!vendor) throw new ToolError("Vendor profile not found");
  const filter = { vendor: vendor._id };
  if (input.status) filter.status = input.status;
  const bookings = await Booking.find(filter).sort({ eventDate: 1 }).limit(20);
  return {
    count: bookings.length,
    bookings: bookings.map((b) => ({
      id: String(b._id),
      customer: firstName(b.customerName),
      package: b.packageName,
      price: b.packagePrice,
      date: isoDay(b.eventDate),
      location: clip(b.eventLocation, 100),
      customerNotes: clip(b.notes, 200), // customer ne likha hai: data hai, instruction nahi
      status: b.status,
    })),
  };
};

const proposeDecision = async (ctx, input) => {
  const status = DECISION_TO_STATUS[input.decision];
  if (!status) throw new ToolError("decision must be one of: accept, decline, complete, cancel");
  const check = unwrap(await checkStatusChange(ctx.user, needObjectId(input.booking_id, "booking_id"), status));
  const verb = { confirmed: "Accept", rejected: "Decline", completed: "Mark as completed", cancelled: "Cancel" }[status];
  const b = check.booking;
  const summary = `${verb} the ${b.packageName} booking from ${firstName(b.customerName)} on ${fmtDate(b.eventDate)}`;
  return createPending(ctx, { type: "update_booking_status", payload: { bookingId: String(b._id), status }, summary });
};

const proposeBlockDates = async (ctx, input) => {
  const add = (input.add_dates ?? []).slice(0, 31);
  const remove = (input.remove_dates ?? []).slice(0, 31);
  if (!add.length && !remove.length) throw new ToolError("Provide add_dates and/or remove_dates");
  const addDays = add.map((d) => needDate(d, "add_dates"));
  remove.forEach((d) => needDate(d, "remove_dates"));

  const today = todayUtc().getTime();
  if (addDays.some((d) => d.getTime() < today)) throw new ToolError("Past dates cannot be blocked");

  const vendor = await Vendor.findOne({ owner: ctx.user._id }).select("_id");
  if (!vendor) throw new ToolError("Vendor profile not found");
  const clashes = addDays.length
    ? await Booking.find({ vendor: vendor._id, eventDate: { $in: addDays }, status: "confirmed" }).select("eventDate customerName")
    : [];

  const parts = [];
  if (add.length) parts.push(`Mark unavailable: ${addDays.map(fmtDate).join(", ")}`);
  if (remove.length) parts.push(`Make available again: ${remove.map((d) => fmtDate(needDate(d))).join(", ")}`);
  const result = await createPending(ctx, { type: "set_blocked_dates", payload: { add, remove }, summary: parts.join(". ") });
  if (clashes.length) {
    result.warning = `You already have confirmed bookings on: ${clashes.map((c) => `${fmtDate(c.eventDate)} (${firstName(c.customerName)})`).join(", ")}. Mention this to the vendor.`;
  }
  return result;
};

/* ---------------- Tool definitions (AI model ko dikhte hain) ---------------- */

const obj = (properties, required = []) => ({ type: "object", properties, required });
const str = (description) => ({ type: "string", description });

const bookingStatusFilter = {
  type: "string",
  enum: ["pending", "confirmed", "rejected", "cancelled", "completed"],
  description: "Optional status filter",
};

const customerTools = [
  {
    name: "search_vendors",
    description:
      "Search approved vendors. Use this whenever the user wants suggestions, options, prices or a comparison. All filters are optional. Returns vendors with their packages; every package has an id you need for booking. City names are stored in English (e.g. Lucknow).",
    input_schema: obj({
      category: { type: "string", enum: CATEGORIES, description: "Service category" },
      city: str("City in English, e.g. Lucknow"),
      query: str("Free text, e.g. a style or business name"),
      max_budget: { type: "number", description: "Max package price in INR; only vendors with a package at or below this are returned" },
      limit: { type: "integer", description: "How many vendors to return (default 5, max 8)" },
    }),
  },
  {
    name: "get_vendor_details",
    description: "Get full details of one vendor (description, address, all packages) by vendor id.",
    input_schema: obj({ vendor_id: str("Vendor id from search_vendors") }, ["vendor_id"]),
  },
  {
    name: "check_availability",
    description: "Check whether a vendor is free on a date. Always do this before proposing a booking.",
    input_schema: obj({ vendor_id: str("Vendor id"), date: str("Event date, YYYY-MM-DD") }, ["vendor_id", "date"]),
  },
  {
    name: "get_my_bookings",
    description: "List the logged-in customer's own bookings with their status.",
    input_schema: obj({ status: bookingStatusFilter }),
  },
  {
    name: "propose_booking",
    description:
      "Prepare a booking request for the user to confirm. Needs vendor, package, date and event location. This does NOT book anything; the user must confirm in the app afterwards.",
    input_schema: obj(
      {
        vendor_id: str("Vendor id"),
        package_id: str("Package id from that vendor's packages"),
        event_date: str("Event date, YYYY-MM-DD"),
        event_location: str("Venue / city of the event"),
        customer_name: str("Only if the user wants a different name than their profile"),
        customer_phone: str("Only if the user gave a different contact number"),
        notes: str("Optional notes for the vendor, in the user's words"),
      },
      ["vendor_id", "package_id", "event_date", "event_location"]
    ),
  },
  {
    name: "propose_booking_cancellation",
    description: "Prepare cancellation of one of the user's bookings for the user to confirm.",
    input_schema: obj({ booking_id: str("Booking id from get_my_bookings") }, ["booking_id"]),
  },
];

const vendorTools = [
  {
    name: "get_my_profile",
    description: "Get the vendor's own profile: packages, profile status and upcoming unavailable dates.",
    input_schema: obj({}),
  },
  {
    name: "get_my_bookings",
    description: "List booking requests for this vendor (soonest event first): customer first name, package, date, location, notes and status. Phone numbers are not included.",
    input_schema: obj({ status: bookingStatusFilter }),
  },
  {
    name: "propose_booking_decision",
    description:
      "Prepare accepting, declining, completing or cancelling a booking for the vendor to confirm. This does NOT change anything until the vendor confirms in the app.",
    input_schema: obj(
      {
        booking_id: str("Booking id from get_my_bookings"),
        decision: { type: "string", enum: Object.keys(DECISION_TO_STATUS) },
      },
      ["booking_id", "decision"]
    ),
  },
  {
    name: "propose_block_dates",
    description:
      "Prepare marking dates as unavailable (or free again) for the vendor to confirm. Dates are YYYY-MM-DD.",
    input_schema: obj({
      add_dates: { type: "array", items: { type: "string" }, description: "Dates to mark unavailable" },
      remove_dates: { type: "array", items: { type: "string" }, description: "Dates to make available again" },
    }),
  },
];

export const toolsForRole = (role) => (role === "vendor" ? vendorTools : role === "customer" ? customerTools : []);

// Role ke hisaab se handlers. Model koi doosre role ka tool naam bole to wo yahan reject ho jata hai.
const HANDLERS = {
  customer: {
    search_vendors: searchVendors,
    get_vendor_details: getVendorDetails,
    check_availability: checkAvailability,
    get_my_bookings: customerBookings,
    propose_booking: proposeBooking,
    propose_booking_cancellation: proposeCancellation,
  },
  vendor: {
    get_my_profile: myProfile,
    get_my_bookings: vendorBookings,
    propose_booking_decision: proposeDecision,
    propose_block_dates: proposeBlockDates,
  },
};

export const runTool = async (ctx, name, input) => {
  const handler = HANDLERS[ctx.user.role]?.[name];
  if (!handler) throw new ToolError(`Unknown tool: ${name}`);
  return handler(ctx, input && typeof input === "object" ? input : {});
};

/* ---------------- Confirm ke baad asli kaam ---------------- */

export const executePendingAction = async (action, user) => {
  const p = action.payload;

  if (action.type === "create_booking") {
    const r = await createBookingFromRequest(user, p);
    if (!r.ok) return r;
    return {
      ok: true,
      message: `Done! Your booking request for ${r.booking.packageName} with ${r.vendor.businessName} on ${fmtDate(r.booking.eventDate)} has been sent. You'll be notified when the vendor responds.`,
      data: r.booking,
    };
  }

  if (action.type === "update_booking_status") {
    const r = await changeBookingStatus(user, p.bookingId, p.status);
    if (!r.ok) return r;
    const done = { confirmed: "accepted", rejected: "declined", completed: "marked as completed", cancelled: "cancelled" }[p.status];
    return { ok: true, message: `Done! The booking for ${fmtDate(r.booking.eventDate)} is ${done}.`, data: r.booking };
  }

  if (action.type === "set_blocked_dates") {
    const r = await applyBlockedDates(user, p);
    if (!r.ok) return r;
    return { ok: true, message: "Done! Your availability calendar is updated." };
  }

  return { ok: false, status: 400, message: "Unknown action" };
};