
import express from "express";

import {
  createOrder,
  getUserOrders,
  getAllOrders,
  updateOrderStatus,
  getOrderById,
  getOrderTimeline,
  getAdminDashboard,
} from "../controllers/orderController";

import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminMiddleware";
import { upload } from "../config/multer";

const router = express.Router();

// Create order
router.post("/", protect, upload.single("design"), createOrder);

// Customer orders
router.get("/my", protect, getUserOrders);

// Admin dashboard
router.get("/admin/dashboard", protect, adminOnly, getAdminDashboard);

// Admin order management
router.get("/", protect, adminOnly, getAllOrders);
router.patch("/:id", protect, adminOnly, updateOrderStatus);

// Order details and timeline
router.get("/:id", protect, getOrderById);
router.get("/:id/timeline", protect, getOrderTimeline);

export default router;
