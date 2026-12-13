// Demo listings. Owners are placeholder users with no Firebase login, so these
// vendors are display-only (bookings work, but nobody can log in to answer them).
// Usage: npm run seed
import "../config/env.js";
import mongoose from "mongoose";
import User from "../models/User.js";
import Vendor from "../models/Vendor.js";
import { toGeoPoint } from "../utils/serviceArea.js";

const img = (id) => `https://images.unsplash.com/${id}?auto=format&fit=crop&w=1000&q=80`;

const demo = [
  {
    businessName: "Lens & Vows Photography",
    category: "Photographer",
    city: "Lucknow",
    description: "Candid wedding photography and cinematic films. Pre-wedding shoots, ceremonies and receptions.",
    image: img("photo-1519741497674-611481863552"),
    geo: [26.8564, 81.007], // Gomti Nagar
    rating: 4.9,
    reviews: 142,
    packages: [
      { name: "Wedding Day Coverage", price: 35000, duration: "8 Hours", features: ["1 lead photographer", "400+ edited photos", "Online gallery"] },
      { name: "Premium Photo + Film", price: 75000, duration: "2 Days", features: ["2 photographers", "Cinematic highlight film", "Printed album"] },
    ],
  },
  {
    businessName: "Glow Bridal Studio",
    category: "Makeup Artist",
    city: "Lucknow",
    description: "HD and airbrush bridal makeup with hair styling and saree draping.",
    image: img("photo-1487412720507-e7ab37603c6f"),
    geo: [26.85, 80.9499], // Hazratganj
    rating: 4.8,
    reviews: 94,
    packages: [
      { name: "Bridal Makeup", price: 15000, duration: "3 Hours", features: ["HD bridal makeup", "Hair styling", "Basic draping"] },
      { name: "Luxury Bridal", price: 25000, duration: "5 Hours", features: ["Airbrush makeup", "Advanced hair styling", "Premium draping"] },
    ],
  },
  {
    businessName: "Royal Mehndi Art",
    category: "Mehndi Artist",
    city: "Lucknow",
    description: "Traditional and modern bridal mehndi designs for weddings and family functions.",
    image: img("photo-1606800052052-a08af7148866"),
    geo: [26.8934, 80.9396], // Aliganj
    rating: 4.9,
    reviews: 128,
    packages: [
      { name: "Bridal Mehndi", price: 5000, duration: "4 Hours", features: ["Bridal hands & feet", "Traditional designs", "Experienced artist"] },
      { name: "Premium Bridal Mehndi", price: 8000, duration: "6 Hours", features: ["Arabic + traditional mix", "Full hands & feet", "Custom design"] },
    ],
  },
];

await mongoose.connect(process.env.MONGO_URI);

for (const [i, v] of demo.entries()) {
  const { image, geo, ...fields } = v;
  const owner = await User.findOneAndUpdate(
    { email: `demo.vendor${i + 1}@vivahseva.local` },
    {
      $setOnInsert: {
        firebaseUid: `seed-demo-${i + 1}`,
        name: v.businessName,
        phone: "0000000000",
        role: "vendor",
      },
    },
    { upsert: true, new: true }
  );
  await Vendor.findOneAndUpdate(
    { owner: owner._id },
    { ...fields, owner: owner._id, location: toGeoPoint(geo[0], geo[1]), images: [{ url: image, publicId: `demo/${i + 1}` }], isVerified: true, status: "approved" },
    { upsert: true }
  );
}

console.log(`Seeded ${demo.length} demo vendors`);
await mongoose.disconnect();
