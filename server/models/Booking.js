import mongoose from "mongoose";
import { BOOKING_STATUSES } from "../utils/constants.js";

const bookingSchema = new mongoose.Schema(
  {
    customer: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    vendor: { type: mongoose.Schema.Types.ObjectId, ref: "Vendor", required: true, index: true },
    // Snapshot of the package at booking time so later edits don't change history
    packageName: { type: String, required: true, trim: true },
    packagePrice: { type: Number, required: true, min: 0 },
    customerName: { type: String, required: true, trim: true },
    customerPhone: { type: String, required: true, trim: true },
    eventDate: { type: Date, required: true },
    eventLocation: { type: String, required: true, trim: true },
    notes: { type: String, default: "", trim: true, maxlength: 1000 },
    status: { type: String, enum: BOOKING_STATUSES, default: "pending", index: true },
    whatsapp: {
      status: { type: String, enum: ["sent", "failed", "skipped"], default: "skipped" },
      error: { type: String, default: "" },
    },
  },
  { timestamps: true }
);

bookingSchema.index({ vendor: 1, eventDate: 1, status: 1 });
// A vendor can only have ONE confirmed booking per day (DB-level guard against double booking)
bookingSchema.index(
  { vendor: 1, eventDate: 1 },
  { unique: true, partialFilterExpression: { status: "confirmed" } }
);

export default mongoose.model("Booking", bookingSchema);
