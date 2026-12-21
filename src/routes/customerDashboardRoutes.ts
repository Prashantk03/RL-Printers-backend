
import express from "express";

import { getCustomerDashboard } from "../controllers/customerDashboardController";
import { protect } from "../middleware/authMiddleware";

const router = express.Router();

router.use(protect);

router.get("/", getCustomerDashboard);

export default router;
