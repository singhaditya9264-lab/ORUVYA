import { z } from "zod";
import User from "../models/User.js";
import Vendor from "../models/Vendor.js";
import { CATEGORIES } from "../utils/constants.js";
import { parse } from "../utils/validate.js";
import { notifyAdmins } from "../services/notificationService.js";
import { findAreaByCity, toGeoPoint } from "../utils/serviceArea.js";

const phone = z.string().trim().regex(/^[+\d][\d\s-]{7,16}$/, "Enter a valid phone number");

const registerSchema = z.object({
  name: z.string().trim().min(2).max(80),
  phone,
  // Only customer/vendor can be self-selected. Admins are promoted via `npm run make-admin`.
  role: z.enum(["customer", "vendor"]).default("customer"),
  vendor: z
    .object({
      businessName: z.string().trim().min(2).max(100),
      category: z.enum(CATEGORIES),
      city: z.string().trim().min(2).max(60),
      description: z.string().trim().max(1500).optional().default(""),
    })
    .optional(),
});

const profileOf = async (user) => {
  const vendor = user.role === "vendor" ? await Vendor.findOne({ owner: user._id }) : null;
  return { user, vendor };
};

// Called right after Firebase sign-up: creates the MongoDB profile for the Firebase user.
export const register = async (req, res) => {
  const data = parse(registerSchema, req.body, res);
  if (!data) return;
  const { uid, email } = req.firebase;

  if (!email) return res.status(400).json({ success: false, message: "Your Firebase account has no email" });
  if (data.role === "vendor" && !data.vendor) {
    return res.status(400).json({ success: false, message: "Business details are required for vendors" });
  }

  const existing = await User.findOne({ firebaseUid: uid });
  if (existing) return res.json({ success: true, ...(await profileOf(existing)) });

  // Abhi vendors sirf service area (Lucknow) me join kar sakte hain
  const area = data.role === "vendor" ? findAreaByCity(data.vendor.city) : null;
  if (data.role === "vendor" && !area) {
    return res.status(400).json({
      success: false,
      message: "ORUVYA is currently live only in Lucknow. Vendors from other cities can join once we launch there.",
    });
  }

  if (await User.exists({ email: email.toLowerCase() })) {
    return res.status(409).json({ success: false, message: "An account with this email already exists" });
  }

  const user = await User.create({
    firebaseUid: uid,
    email,
    name: data.name,
    phone: data.phone,
    role: data.role,
  });

  let vendor = null;
  if (data.role === "vendor") {
    try {
      vendor = await Vendor.create({
        owner: user._id,
        phone: data.phone,
        whatsappNumber: data.phone,
        ...data.vendor,
        city: area.name, // "lucknow" -> "Lucknow"
        location: toGeoPoint(area.lat, area.lng), // vendor baad me dashboard se exact shop location set kar sakta hai
      });
    } catch (err) {
      await User.deleteOne({ _id: user._id }); // don't leave a vendor account without a profile
      throw err;
    }
    notifyAdmins({
      type: "vendor_registered",
      title: "New vendor awaiting approval",
      body: `${vendor.businessName} (${vendor.category}, ${vendor.city})`,
      data: { vendorId: String(vendor._id) },
    }).catch((e) => console.error("Admin notify failed:", e.message));
  }

  res.status(201).json({ success: true, user, vendor });
};

export const getMe = async (req, res) => {
  res.json({ success: true, ...(await profileOf(req.user)) });
};

export const updateMe = async (req, res) => {
  const data = parse(z.object({ name: z.string().trim().min(2).max(80).optional(), phone: phone.optional() }), req.body, res);
  if (!data) return;
  Object.assign(req.user, data);
  await req.user.save();
  res.json({ success: true, ...(await profileOf(req.user)) });
};
