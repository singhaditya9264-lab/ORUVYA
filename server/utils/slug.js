// Client ke lib/seo.js ke slugify jaisa hi hona chahiye (dono jagah same URL banana zaroori hai)
export const slugify = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

export const vendorPath = (v) =>
  `/vendors/${[slugify(v.businessName), slugify(v.category), slugify(v.city), String(v._id)].filter(Boolean).join("-")}`;
