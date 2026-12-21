
import { Router } from "express";
import {
  submitEnquiry,
  fetchAllEnquiries,
  fetchEnquiryById,
  editEnquiry,
} from "../controllers/enquiryController";
import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminMiddleware";
import { uploadEnquiryFiles } from "../middleware/uploadEnquiryFiles";

const router = Router();

// Public enquiry submission (guests and registered customers)
router.post(
  "/",
  (req, res, next) => {
    const token = req.headers.authorization;

    if (!token) {
      return next();
    }

    return protect(req, res, next);
  },
  uploadEnquiryFiles,
  submitEnquiry
);

// Admin: fetch all enquiries
router.get("/", protect, adminOnly, fetchAllEnquiries);

// Admin: Fetch single enquiry
router.get("/:id", protect, adminOnly, fetchEnquiryById);

// Admin: Update enquiry
router.patch("/:id", protect, adminOnly, editEnquiry);

export default router;
