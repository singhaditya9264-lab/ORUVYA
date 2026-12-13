import mongoose from "mongoose";
import Vendor from "../models/Vendor.js";
import { CATEGORIES } from "../utils/constants.js";
import { escapeRegex, toUtcDay } from "../utils/validate.js";
import { isDateAvailable } from "../utils/availability.js";
import { parseCoords, findServiceArea, clampRadius } from "../utils/serviceArea.js";

const PUBLIC_FIELDS = "-owner -blockedDates -whatsappNumber -location";

/*
  GET /api/vendors
  Query: category, city, q, page, limit
  Location (optional): lat & lng (+ radius in km, max 40)
    - Visitor Lucknow service area ke andar ho -> us point ke 40 km ke vendors, paas wale pehle
    - Location na ho, galat ho, ya service area ke bahar ho -> normal list (koi filter nahi, koi error nahi)
*/
export const getVendors = async (req, res) => {
  const { category, city, q } = req.query;
  const page = Math.max(parseInt(req.query.page) || 1, 1);
  const limit = Math.min(Math.max(parseInt(req.query.limit) || 12, 1), 50);

  const filter = { status: "approved" };
  if (category && CATEGORIES.includes(category)) filter.category = category;
  if (city) filter.city = new RegExp(`^${escapeRegex(String(city).trim())}$`, "i");
  if (q) {
    const rx = new RegExp(escapeRegex(String(q).trim()), "i");
    filter.$or = [{ businessName: rx }, { description: rx }, { city: rx }];
  }

  const coords = parseCoords(req.query.lat, req.query.lng);
  const served = coords ? findServiceArea(coords.lat, coords.lng) : null;

  if (coords && served) {
    const radiusKm = clampRadius(req.query.radius);
    const [out] = await Vendor.aggregate([
      {
        $geoNear: {
          near: { type: "Point", coordinates: [coords.lng, coords.lat] },
          distanceField: "distanceM",
          maxDistance: radiusKm * 1000,
          spherical: true,
          query: filter,
        },
      },
      {
        $addFields: {
          distanceKm: { $round: [{ $divide: ["$distanceM", 1000] }, 1] },
          band: { $floor: { $divide: ["$distanceM", 5000] } }, // 5 km ke band: pehle sabse paas wale
        },
      },
      { $sort: { band: 1, isVerified: -1, rating: -1, distanceM: 1 } },
      {
        $facet: {
          data: [
            { $skip: (page - 1) * limit },
            { $limit: limit },
            { $project: { owner: 0, blockedDates: 0, whatsappNumber: 0, location: 0, distanceM: 0, band: 0 } },
          ],
          total: [{ $count: "n" }],
        },
      },
    ]);

    const total = out?.total?.[0]?.n ?? 0;
    const data = out?.data ?? [];
    return res.json({ success: true, nearby: true, radiusKm, count: data.length, total, page, pages: Math.ceil(total / limit), data });
  }

  const [data, total] = await Promise.all([
    Vendor.find(filter).select(PUBLIC_FIELDS).sort({ isVerified: -1, rating: -1, createdAt: -1 }).skip((page - 1) * limit).limit(limit),
    Vendor.countDocuments(filter),
  ]);

  res.json({ success: true, nearby: false, count: data.length, total, page, pages: Math.ceil(total / limit), data });
};

export const getVendorById = async (req, res) => {
  const { id } = req.params;
  if (!mongoose.isValidObjectId(id)) return res.status(400).json({ success: false, message: "Invalid vendor ID" });
  const vendor = await Vendor.findOne({ _id: id, status: "approved" }).select(PUBLIC_FIELDS);
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
  res.json({ success: true, data: vendor });
};

export const checkAvailability = async (req, res) => {
  const { id } = req.params;
  const day = toUtcDay(req.query.date);
  if (!mongoose.isValidObjectId(id) || !day) {
    return res.status(400).json({ success: false, message: "Valid vendor id and date (YYYY-MM-DD) are required" });
  }
  const vendor = await Vendor.findOne({ _id: id, status: "approved" }).select("blockedDates");
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor not found" });
  res.json({ success: true, available: await isDateAvailable(vendor, day) });
};
