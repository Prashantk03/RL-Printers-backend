
import express from "express";

import {
  getCustomers,
  getCustomerById,
  getCustomerStats,
} from "../controllers/customerController";

import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminMiddleware";

const router = express.Router();

// All customer management routes are admin-only
router.use(protect, adminOnly);

// Customer statistics
router.get("/stats", getCustomerStats);

// Customer listing and search
router.get("/", getCustomers);

// Individual customer details and order history
router.get("/:id", getCustomerById);

export default router;
