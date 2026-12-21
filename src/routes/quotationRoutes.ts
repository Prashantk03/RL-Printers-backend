
import express from "express";

import {
  createQuotation,
  fetchAllQuotations,
  fetchQuotationById,
  editQuotation,
  downloadQuotationPdf,
  sendQuotation,
} from "../controllers/quotationController";

import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminMiddleware";

const router = express.Router();

// All quotation routes are admin-only
router.use(protect, adminOnly);

// Create quotation
router.post("/", createQuotation);

// Get all quotations
router.get("/", fetchAllQuotations);

// Download quotation
router.get("/:id/pdf", downloadQuotationPdf);

// Send quotation
router.post("/:id/send", sendQuotation);

// Get quotation details
router.get("/:id", fetchQuotationById);

// Update draft quotation
router.patch("/:id", editQuotation);

export default router;
