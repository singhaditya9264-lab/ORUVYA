import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import {
  createBooking,
  getMyBookings,
  getVendorBookings,
  updateBookingStatus,
} from "../controllers/bookingController.js";

const router = Router();
router.use(requireAuth);

router.post("/", requireRole("customer"), createBooking);
router.get("/mine", requireRole("customer"), getMyBookings);
router.get("/vendor", requireRole("vendor"), getVendorBookings);
router.patch("/:id/status", requireRole("customer", "vendor"), updateBookingStatus);
export default router;
