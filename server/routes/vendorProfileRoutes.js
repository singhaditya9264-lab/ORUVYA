import { Router } from "express";
import { requireAuth, requireRole } from "../middleware/auth.js";
import { uploadImages as multerUpload } from "../middleware/upload.js";
import * as c from "../controllers/vendorProfileController.js";

const router = Router();
router.use(requireAuth, requireRole("vendor"), c.loadMyVendor);

router.get("/me", c.getMyVendor);
router.put("/me", c.updateMyVendor);

router.post("/images", multerUpload, c.uploadImages);
router.delete("/images", c.deleteImage);

router.post("/packages", c.addPackage);
router.put("/packages/:packageId", c.updatePackage);
router.delete("/packages/:packageId", c.deletePackage);

router.put("/blocked-dates", c.setBlockedDates);
export default router;
