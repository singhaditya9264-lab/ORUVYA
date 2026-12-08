// Usage: npm run make-admin -- someone@example.com
// The person must have registered through the app first (so a profile exists).
import "../config/env.js";
import mongoose from "mongoose";
import User from "../models/User.js";

const email = process.argv[2]?.toLowerCase();
if (!email) {
  console.error("Usage: npm run make-admin -- <email>");
  process.exit(1);
}

await mongoose.connect(process.env.MONGO_URI);
const user = await User.findOneAndUpdate({ email }, { role: "admin" }, { new: true });
console.log(user ? `${user.email} is now an admin` : `No user found with email ${email}. Register in the app first.`);
await mongoose.disconnect();
