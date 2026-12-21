
import express from "express";

import {
  getMyQuotations,
  getMyQuotationById,
  downloadMyQuotationPdf,
  acceptMyQuotation,
} from "../controllers/customerQuotationController";

import { protect } from "../middleware/authMiddleware";

const router = express.Router();

// All customer quotation routes require authentication
router.use(protect);

// Get logged-in customer's quotations
router.get("/", getMyQuotations);

// Download PDF - keep this before /:id
router.get("/:id/pdf", downloadMyQuotationPdf);

// Accept quotation and create an order
router.post("/:id/accept", acceptMyQuotation);

// Get individual quotation
router.get("/:id", getMyQuotationById);

export default router;
