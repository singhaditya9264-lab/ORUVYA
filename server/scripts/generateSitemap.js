// sitemap.xml + robots.txt banata hai (client/public me) asli domain aur saare approved vendors ke saath.
// Usage:  SITE_URL=https://your-domain.com ko server/.env me daalo, phir  npm run generate-sitemap
// Client build / deploy se PEHLE chalao, aur naye vendors aane par dobara.
import "../config/env.js";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import mongoose from "mongoose";
import Vendor from "../models/Vendor.js";
import { vendorPath } from "../utils/slug.js";

const siteUrl = (process.env.SITE_URL || "").replace(/\/+$/, "");
if (!/^https?:\/\//.test(siteUrl)) {
  console.error("Set SITE_URL in server/.env first, e.g. SITE_URL=https://your-domain.com");
  process.exit(1);
}

// lib/seo.js ke LANDING_PAGES ke paths
const STATIC_PATHS = [
  { loc: "/", priority: "1.0" },
  { loc: "/vendors", priority: "0.8" },
  { loc: "/wedding-photographers-in-lucknow", priority: "0.9" },
  { loc: "/bridal-makeup-artists-in-lucknow", priority: "0.9" },
  { loc: "/mehndi-artists-in-lucknow", priority: "0.9" },
];

const esc = (s) => s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const day = (d) => new Date(d).toISOString().slice(0, 10);

await mongoose.connect(process.env.MONGO_URI);
const vendors = await Vendor.find({ status: "approved" }).select("businessName category city updatedAt").lean();
await mongoose.disconnect();

const urls = [
  ...STATIC_PATHS.map((p) => `  <url><loc>${esc(siteUrl + p.loc)}</loc><priority>${p.priority}</priority></url>`),
  ...vendors.map(
    (v) => `  <url><loc>${esc(siteUrl + vendorPath(v))}</loc><lastmod>${day(v.updatedAt)}</lastmod><priority>0.7</priority></url>`
  ),
];

const xml = `<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n${urls.join("\n")}\n</urlset>\n`;
const robots = `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /vendor/dashboard\nDisallow: /my-bookings\nDisallow: /profile\nDisallow: /api/\n\nSitemap: ${siteUrl}/sitemap.xml\n`;

const here = path.dirname(fileURLToPath(import.meta.url));
const publicDir = path.resolve(here, "../../client/public");
fs.writeFileSync(path.join(publicDir, "sitemap.xml"), xml);
fs.writeFileSync(path.join(publicDir, "robots.txt"), robots);
console.log(`Done: ${STATIC_PATHS.length} pages + ${vendors.length} vendors -> client/public/sitemap.xml and robots.txt`);
