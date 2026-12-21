import { Router } from "express";
import {
  fetchSettings,
  fetchAdminSettings,
  saveSettings,
} from "../controllers/settingsController";
import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminMiddleware";

const router = Router();

// Public business information
router.get("/", fetchSettings);

// Admin settings
router.get("/admin", protect, adminOnly, fetchAdminSettings);

// Update settings (admin only)
router.put("/", protect, adminOnly, saveSettings);

export default router;