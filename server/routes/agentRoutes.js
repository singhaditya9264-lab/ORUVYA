import { Router } from "express";
import rateLimit from "express-rate-limit";
import { env } from "../config/env.js";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { chat, confirmAction, cancelAction } from "../controllers/agentController.js";

const router = Router();
router.use(requireAuth, requireRole("customer", "vendor"));

// Har user ke liye alag limit (IP ke hisaab se nahi), taaki AI ka kharcha control mein rahe
const chatLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: env.agent.hourlyLimit,
  keyGenerator: (req) => String(req.user._id),
  standardHeaders: true,
  legacyHeaders: false,
  message: { success: false, message: "You have reached the hourly limit for the assistant. Please try again later." },
});

router.post("/chat", chatLimiter, chat);
router.post("/actions/:id/confirm", confirmAction);
router.post("/actions/:id/cancel", cancelAction);

export default router;