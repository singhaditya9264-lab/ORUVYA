import mongoose from "mongoose";

// Agent jo kaam karna chahta hai (booking, accept/decline, date block), wo pehle yahan "pending" save hota hai.
// Asli kaam tabhi hota hai jab user Confirm dabaye ya bolke confirm kare (/api/agent/actions/:id/confirm).
const agentActionSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: "User", required: true, index: true },
    type: { type: String, enum: ["create_booking", "update_booking_status", "set_blocked_dates"], required: true },
    payload: { type: mongoose.Schema.Types.Mixed, required: true },
    summary: { type: String, required: true },
    status: { type: String, enum: ["pending", "processing", "done", "cancelled", "failed"], default: "pending" },
    // MongoDB TTL index: expire hone ke baad document apne aap delete ho jata hai
    expiresAt: { type: Date, required: true, index: { expireAfterSeconds: 0 } },
  },
  { timestamps: true }
);

export default mongoose.model("AgentAction", agentActionSchema);