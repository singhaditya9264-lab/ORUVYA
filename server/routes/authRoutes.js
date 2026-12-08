import { Router } from "express";
import { register, getMe, updateMe } from "../controllers/authController.js";
import { verifyToken, requireAuth } from "../middleware/auth.js";

const router = Router();
router.post("/register", verifyToken, register);
router.get("/me", requireAuth, getMe);
router.patch("/me", requireAuth, updateMe);
export default router;
