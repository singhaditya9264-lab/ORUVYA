import { Router } from "express";
import { getVendors, getVendorById, checkAvailability } from "../controllers/vendorController.js";

const router = Router();
router.get("/", getVendors);
router.get("/:id/availability", checkAvailability);
router.get("/:id", getVendorById);
export default router;
