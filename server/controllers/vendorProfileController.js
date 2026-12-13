import { z } from "zod";
import Vendor from "../models/Vendor.js";
import { getCloudinary } from "../config/cloudinary.js";
import { parse, toUtcDay, todayUtc } from "../utils/validate.js";
import { findAreaByCity, findServiceArea, toGeoPoint } from "../utils/serviceArea.js";

const MAX_IMAGES = 12;

export const loadMyVendor = async (req, res, next) => {
  const vendor = await Vendor.findOne({ owner: req.user._id });
  if (!vendor) return res.status(404).json({ success: false, message: "Vendor profile not found" });
  req.vendor = vendor;
  next();
};

export const getMyVendor = (req, res) => res.json({ success: true, data: req.vendor });

const profileSchema = z.object({
  businessName: z.string().trim().min(2).max(100).optional(),
  description: z.string().trim().max(1500).optional(),
  city: z.string().trim().min(2).max(60).optional(),
  address: z.string().trim().max(200).optional(),
  phone: z.string().trim().max(20).optional(),
  whatsappNumber: z.string().trim().max(20).optional(),
  // Exact shop location (browser GPS se). Dono saath me chahiye.
  latitude: z.coerce.number().min(-90).max(90).optional(),
  longitude: z.coerce.number().min(-180).max(180).optional(),
});

export const updateMyVendor = async (req, res) => {
  const data = parse(profileSchema, req.body, res);
  if (!data) return;
  const { latitude, longitude, ...fields } = data;

  if ((latitude === undefined) !== (longitude === undefined)) {
    return res.status(400).json({ success: false, message: "Both latitude and longitude are required" });
  }

  const cityName = fields.city ?? req.vendor.city;
  const area = findAreaByCity(cityName);
  if (fields.city !== undefined) {
    if (!area) {
      return res.status(400).json({ success: false, message: "ORUVYA is currently live only in Lucknow. Please choose Lucknow as your city." });
    }
    fields.city = area.name;
  }

  if (latitude !== undefined) {
    if (!findServiceArea(latitude, longitude)) {
      return res.status(400).json({ success: false, message: "Your shop location must be within 40 km of Lucknow." });
    }
    req.vendor.location = toGeoPoint(latitude, longitude);
  } else if (area && !req.vendor.location) {
    // Purane vendors jinki location set nahi thi: shehar ke center se shuru karo
    req.vendor.location = toGeoPoint(area.lat, area.lng);
  }

  Object.assign(req.vendor, fields);
  await req.vendor.save();
  res.json({ success: true, data: req.vendor });
};

/* ---------- Images (Cloudinary) ---------- */

const uploadBuffer = (buffer, folder) =>
  new Promise((resolve, reject) => {
    const stream = getCloudinary().uploader.upload_stream(
      {
        folder,
        resource_type: "image",
        transformation: [{ width: 1600, height: 1600, crop: "limit" }, { quality: "auto", fetch_format: "auto" }],
      },
      (err, result) => (err ? reject(err) : resolve(result))
    );
    stream.end(buffer);
  });

export const uploadImages = async (req, res) => {
  const files = req.files || [];
  if (!files.length) return res.status(400).json({ success: false, message: "No images received" });
  if (req.vendor.images.length + files.length > MAX_IMAGES) {
    return res.status(400).json({ success: false, message: `You can have at most ${MAX_IMAGES} images` });
  }

  const folder = `vivahseva/vendors/${req.vendor._id}`;
  const results = await Promise.all(files.map((f) => uploadBuffer(f.buffer, folder)));
  req.vendor.images.push(...results.map((r) => ({ url: r.secure_url, publicId: r.public_id })));
  await req.vendor.save();
  res.status(201).json({ success: true, data: req.vendor });
};

export const deleteImage = async (req, res) => {
  const publicId = String(req.query.publicId || "");
  const image = req.vendor.images.find((i) => i.publicId === publicId);
  if (!image) return res.status(404).json({ success: false, message: "Image not found" });

  try {
    await getCloudinary().uploader.destroy(publicId);
  } catch (err) {
    console.error("Cloudinary delete failed:", err.message); // still remove from our DB
  }
  req.vendor.images = req.vendor.images.filter((i) => i.publicId !== publicId);
  await req.vendor.save();
  res.json({ success: true, data: req.vendor });
};

/* ---------- Packages ---------- */

const packageSchema = z.object({
  name: z.string().trim().min(2).max(80),
  price: z.coerce.number().min(0).max(10_000_000),
  duration: z.string().trim().max(40).optional().default(""),
  features: z.array(z.string().trim().min(1).max(100)).max(12).optional().default([]),
});

export const addPackage = async (req, res) => {
  const data = parse(packageSchema, req.body, res);
  if (!data) return;
  if (req.vendor.packages.length >= 10) return res.status(400).json({ success: false, message: "Maximum 10 packages" });
  req.vendor.packages.push(data);
  await req.vendor.save();
  res.status(201).json({ success: true, data: req.vendor });
};

export const updatePackage = async (req, res) => {
  const data = parse(packageSchema, req.body, res);
  if (!data) return;
  const pkg = req.vendor.packages.id(req.params.packageId);
  if (!pkg) return res.status(404).json({ success: false, message: "Package not found" });
  pkg.set(data);
  await req.vendor.save();
  res.json({ success: true, data: req.vendor });
};

export const deletePackage = async (req, res) => {
  const pkg = req.vendor.packages.id(req.params.packageId);
  if (!pkg) return res.status(404).json({ success: false, message: "Package not found" });
  pkg.deleteOne();
  await req.vendor.save();
  res.json({ success: true, data: req.vendor });
};

/* ---------- Availability ---------- */

export const setBlockedDates = async (req, res) => {
  const data = parse(z.object({ dates: z.array(z.string()).max(366) }), req.body, res);
  if (!data) return;
  const today = todayUtc().getTime();
  const days = data.dates.map(toUtcDay);
  if (days.some((d) => !d)) return res.status(400).json({ success: false, message: "Dates must be YYYY-MM-DD" });

  const unique = [...new Map(days.filter((d) => d.getTime() >= today).map((d) => [d.getTime(), d])).values()];
  req.vendor.blockedDates = unique.sort((a, b) => a - b);
  await req.vendor.save();
  res.json({ success: true, data: req.vendor });
};
