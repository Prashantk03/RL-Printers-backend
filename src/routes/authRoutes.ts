
import express from "express";

import {
  registerUser,
  loginUser,
  verifyRegistrationOTP,
  resendRegistrationOTP,
  getCurrentUser,
  updateCurrentUser,
  changePassword,
  requestEmailChangeOTP,
  verifyEmailChangeOTP,
} from "../controllers/authController";

import { protect } from "../middleware/authMiddleware";

const router = express.Router();

// Public authentication
router.post("/register", registerUser);
router.post("/login", loginUser);

// Registration email OTP
router.post("/verify-registration-otp", verifyRegistrationOTP);
router.post("/resend-registration-otp", resendRegistrationOTP);

// Authenticated account management
router.get("/me", protect, getCurrentUser);
router.put("/me", protect, updateCurrentUser);
router.put("/change-password", protect, changePassword);

// Authenticated email change verification
router.post("/request-email-change", protect, requestEmailChangeOTP);
router.post("/verify-email-change", protect, verifyEmailChangeOTP);

export default router;
