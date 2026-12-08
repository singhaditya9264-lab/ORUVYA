import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import * as c from "../controllers/adminController.js";

const router = Router();
router.use(requireAuth, requireRole("admin"));

router.get("/stats", c.getStats);
router.get("/vendors", c.listVendors);
router.patch("/vendors/:id", c.updateVendor);
router.get("/users", c.listUsers);
router.patch("/users/:id", c.updateUser);
router.get("/bookings", c.listBookings);
export default router;
