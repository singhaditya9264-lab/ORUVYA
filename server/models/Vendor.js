import mongoose from "mongoose";
import { CATEGORIES, VENDOR_STATUSES } from "../utils/constants.js";

const packageSchema = new mongoose.Schema({
  name: { type: String, required: true, trim: true },
  price: { type: Number, required: true, min: 0 },
  duration: { type: String, default: "", trim: true },
  features: { type: [String], default: [] },
});

const imageSchema = new mongoose.Schema(
  { url: { type: String, required: true }, publicId: { type: String, required: true } },
  { _id: false }
);

// GeoJSON point: coordinates = [longitude, latitude]
const pointSchema = new mongoose.Schema(
  {
    type: { type: String, enum: ["Point"], required: true },
    coordinates: { type: [Number], required: true },
  },
  { _id: false }
);

const vendorSchema = new mongoose.Schema(
  {
    owner: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, unique: true },
    businessName: { type: String, required: true, trim: true },
    category: { type: String, required: true, enum: CATEGORIES, index: true },
    description: { type: String, default: "", trim: true },
    city: { type: String, required: true, trim: true, index: true },
    address: { type: String, default: "", trim: true },
    // Shop ki location (distance filter ke liye). Public API me kabhi nahi bheji jaati.
    location: { type: pointSchema, default: undefined },
    phone: { type: String, default: "", trim: true },
    // Number that receives WhatsApp booking alerts. Falls back to phone.
    whatsappNumber: { type: String, default: "", trim: true },
    images: { type: [imageSchema], default: [] },
    packages: { type: [packageSchema], default: [] },
    // Dates (UTC midnight) the vendor has marked unavailable
    blockedDates: { type: [Date], default: [] },
    rating: { type: Number, default: 0, min: 0, max: 5 },
    reviews: { type: Number, default: 0 },
    isVerified: { type: Boolean, default: false },
    status: { type: String, enum: VENDOR_STATUSES, default: "pending", index: true },
  },
  { timestamps: true }
);

vendorSchema.index({ location: "2dsphere" });
vendorSchema.index({ businessName: "text", description: "text", city: "text" });

export default mongoose.model("Vendor", vendorSchema);
