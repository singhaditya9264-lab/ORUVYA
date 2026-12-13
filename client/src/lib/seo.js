// Saari SEO settings ek jagah. Domain badalna ho to client/.env me VITE_SITE_URL badlo.
export const SITE_NAME = "ORUVYA";
export const SITE_URL = (import.meta.env.VITE_SITE_URL || window.location.origin).replace(/\/+$/, "");
export const DEFAULT_IMAGE = "/og-image.jpg";
export const DEFAULT_DESCRIPTION =
  "Find and book trusted wedding photographers, bridal makeup artists and mehndi artists in Lucknow. Compare packages, check availability and send a booking request online with ORUVYA.";

// URL ke liye safe text: "Lens & Vows Photography" -> "lens-vows-photography"
export const slugify = (s) =>
  String(s ?? "")
    .toLowerCase()
    .normalize("NFKD")
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60);

// Vendor ka URL: /vendors/lens-vows-photography-photographer-lucknow-<mongoId>
export const vendorPath = (v) =>
  `/vendors/${[slugify(v.businessName), slugify(v.category), slugify(v.city), v._id].filter(Boolean).join("-")}`;

// URL se Mongo id nikalo (purane /vendors/<id> links bhi chalte rahenge)
export const idFromParam = (param) => /([a-f0-9]{24})$/i.exec(param || "")?.[1] ?? param;

// Category + shehar ke landing pages. Google par "wedding photographer in lucknow" jaisi searches inhi se aati hain.
// Naya shehar / service jodna ho to yahan ek entry add karo aur server/scripts/generateSitemap.js me bhi path jodo.
export const LANDING_PAGES = [
  {
    path: "/wedding-photographers-in-lucknow",
    category: "Photographer",
    label: "Wedding Photographers",
    title: "Wedding Photographers in Lucknow – Compare & Book Online | ORUVYA",
    h1: "Wedding Photographers in Lucknow",
    description:
      "Find wedding photographers in Lucknow on ORUVYA. Compare packages, check date availability and send a booking request online. Candid, cinematic and pre-wedding shoots.",
    intro: [
      "Your wedding photographs are the one thing you keep for life. On ORUVYA you can browse photographers in Lucknow who have been approved by our team, look at their work and packages side by side, and check whether they are free on your date before you send a request.",
      "Whether you want candid coverage, a cinematic wedding film or a pre-wedding shoot, pick a package, share your event date and venue, and the photographer is notified instantly.",
    ],
    hindi: "लखनऊ में शादी के लिए भरोसेमंद वेडिंग फोटोग्राफर चुनें, पैकेज की तुलना करें और सीधे बुकिंग रिक्वेस्ट भेजें।",
  },
  {
    path: "/bridal-makeup-artists-in-lucknow",
    category: "Makeup Artist",
    label: "Bridal Makeup Artists",
    title: "Bridal Makeup Artists in Lucknow – Compare & Book Online | ORUVYA",
    h1: "Bridal Makeup Artists in Lucknow",
    description:
      "Find bridal makeup artists in Lucknow on ORUVYA. Compare bridal makeup, hair styling and draping packages, check availability and book online.",
    intro: [
      "Bridal makeup is easier to plan when you can compare artists and packages in one place. ORUVYA lists makeup artists in Lucknow with their services, prices and availability, so you can shortlist without endless phone calls.",
      "Look for bridal makeup, engagement and party looks, hair styling or saree draping, then send a booking request for your date directly from the artist's profile.",
    ],
    hindi: "लखनऊ में दुल्हन के लिए मेकअप आर्टिस्ट खोजें, पैकेज देखें और अपनी तारीख की उपलब्धता जांचें।",
  },
  {
    path: "/mehndi-artists-in-lucknow",
    category: "Mehndi Artist",
    label: "Mehndi Artists",
    title: "Mehndi Artists in Lucknow – Bridal & Function Mehndi | ORUVYA",
    h1: "Mehndi Artists in Lucknow",
    description:
      "Find mehndi artists in Lucknow on ORUVYA for bridal and family function mehndi. Compare designs and packages, check availability and book online.",
    intro: [
      "From traditional bridal mehndi to modern Arabic and minimal designs, find mehndi artists in Lucknow for your wedding and every function around it, such as sangeet, engagement and Karwa Chauth.",
      "Compare packages, see which artists are free on your date and send a request in a few taps. Bookings reach the artist instantly, and you can track every request in one place.",
    ],
    hindi: "लखनऊ में शादी और फंक्शन के लिए मेहंदी आर्टिस्ट खोजें, डिज़ाइन और पैकेज की तुलना करें।",
  },
];

export const landingForCategory = (category) => LANDING_PAGES.find((l) => l.category === category);
export const landingForPath = (path) => LANDING_PAGES.find((l) => l.path === path);
