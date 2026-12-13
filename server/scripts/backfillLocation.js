// Purane vendors (jinki location nahi hai) ko unke shehar ke center ki location de deta hai,
// taaki location filter me wo dikhein. Bar-bar chalane se koi nuksaan nahi.
// Usage: npm run backfill-location
import "../config/env.js";
import mongoose from "mongoose";
import Vendor from "../models/Vendor.js";
import { SERVICE_AREAS, toGeoPoint } from "../utils/serviceArea.js";
import { escapeRegex } from "../utils/validate.js";

await mongoose.connect(process.env.MONGO_URI);
await Vendor.syncIndexes(); // 2dsphere index banao

let total = 0;
for (const area of SERVICE_AREAS) {
  const r = await Vendor.updateMany(
    { location: { $exists: false }, city: new RegExp(`^${escapeRegex(area.name)}$`, "i") },
    { $set: { location: toGeoPoint(area.lat, area.lng), city: area.name } }
  );
  console.log(`${area.name}: ${r.modifiedCount} vendors updated`);
  total += r.modifiedCount;
}

const outside = await Vendor.countDocuments({ location: { $exists: false } });
if (outside) console.log(`Note: ${outside} vendors are outside the service area and stay hidden from location search.`);
console.log(`Done. ${total} vendors got a location.`);
await mongoose.disconnect();
