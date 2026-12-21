
import { Request, Response } from "express";
import {
  registerUserService,
  loginUserService,
  changePasswordService,
  verifyRegistrationOTPService,
  requestEmailChangeService,
  verifyEmailChangeService
} from "../services/authService";

import { sendEmailOTPService } from "../services/emailOtpService";
import { generateToken } from "../utils/generateToken";
import asyncHandler from "express-async-handler";
import User from "../models/User";

// ==========================================
// REGISTER USER
// ==========================================

export const registerUser = asyncHandler(
  async (req: Request, res: Response) => {
    const { name, email, password } = req.body;

    if (!name?.trim() || !email?.trim() || !password) {
      res.status(400);
      throw new Error("Name, email and password are required.");
    }

    const user = await registerUserService(name, email, password);

    res.status(200).json({
      success: true,
      message: "Registration received. Please verify your email using the OTP sent to you.",
      requiresVerification: true,
      email: user.email,
    });
  }
);

// ==========================================
// VERIFY REGISTRATION OTP
// ==========================================

export const verifyRegistrationOTP = asyncHandler(
  async (req: Request, res: Response) => {
    const { email, otp } = req.body;

    if (!email?.trim() || !otp) {
      res.status(400);
      throw new Error("Email and OTP are required.");
    }

    const user = await verifyRegistrationOTPService(email, otp);

    const token = generateToken(user._id.toString());

    res.status(200).json({
      success: true,
      message: "Email verified successfully. Your account is now active.",
      token,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        customerType: user.customerType || "individual",
      },
    });
  }
);

// ==========================================
// RESEND REGISTRATION OTP
// ==========================================

export const resendRegistrationOTP = asyncHandler(
  async (req: Request, res: Response) => {
    const { email } = req.body;

    if (!email?.trim()) {
      res.status(400);
      throw new Error("Email address is required.");
    }

    const normalizedEmail = email.trim().toLowerCase();

    const user = await User.findOne({
      email: normalizedEmail,
    });

    if (!user) {
      res.status(404);
      throw new Error("Registration not found. Please register first.");
    }

    if (user.isEmailVerified) {
      res.status(400);
      throw new Error("This email address is already verified.");
    }

    const result = await sendEmailOTPService(
      normalizedEmail,
      "registration",
      user._id.toString()
    );

    res.status(200).json({
      success: true,
      message: "A new verification OTP has been sent to your email.",
      expiresIn: result.expiresIn,
      resendAfter: result.resendAfter,
    });
  }
);

// ==========================================
// LOGIN USER
// ==========================================

export const loginUser = asyncHandler(async (req: Request, res: Response) => {
  const { email, password } = req.body;

  if (!email?.trim() || !password) {
    res.status(400);
    throw new Error("Email and password are required.");
  }

  const user = await loginUserService(email, password);
  const token = generateToken(user._id.toString());

  res.status(200).json({
    success: true,
    message: "Login successful",
    token,
    user: {
      id: user._id,
      name: user.name,
      email: user.email,
      role: user.role,
      customerType: user.customerType || "individual",
    },
  });
});

// ==========================================
// GET CURRENT USER
// ==========================================

export const getCurrentUser = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401);
      throw new Error("Not authorized");
    }

    const user = await User.findById(userId).select("-password");

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    res.status(200).json({
      success: true,
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        customerType: user.customerType || "individual",
        phone: user.phone || "",
        companyName: user.companyName || "",
        address: user.address || "",
        gstNumber: user.gstNumber || "",
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
      },
    });
  }
);

// ==========================================
// UPDATE CURRENT USER
// ==========================================

export const updateCurrentUser = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?._id;

    const {
      name,
      email,
      phone,
      customerType,
      companyName,
      address,
      gstNumber,
    } = req.body;

    if (!userId) {
      res.status(401);
      throw new Error("Not authorized");
    }

    if (!name?.trim() || !email?.trim()) {
      res.status(400);
      throw new Error("Name and email are required");
    }

    if (
      customerType &&
      !["individual", "business"].includes(customerType)
    ) {
      res.status(400);
      throw new Error("Invalid customer type");
    }

    const normalizedEmail = email.trim().toLowerCase();
    const normalizedCustomerType = customerType || "individual";

    const existingUser = await User.findOne({
      email: normalizedEmail,
      _id: { $ne: userId },
    });

    if (existingUser) {
      res.status(409);
      throw new Error("Email is already in use");
    }

    const currentUser = await User.findById(userId);

    if (!currentUser) {
      res.status(404);
      throw new Error("User not found");
    }

    // Email changes will be handled by the separate OTP workflow.
    if (normalizedEmail !== currentUser.email) {
      res.status(400);
      throw new Error(
        "Email changes require verification. Please use the email verification process."
      );
    }

    const user = await User.findByIdAndUpdate(
      userId,
      {
        name: name.trim(),
        phone: phone?.trim() || "",
        customerType: normalizedCustomerType,
        companyName:
          normalizedCustomerType === "business"
            ? companyName?.trim() || ""
            : "",
        address: address?.trim() || "",
        gstNumber:
          normalizedCustomerType === "business"
            ? gstNumber?.trim().toUpperCase() || ""
            : "",
      },
      {
        new: true,
        runValidators: true,
      }
    ).select("-password");

    if (!user) {
      res.status(404);
      throw new Error("User not found");
    }

    res.status(200).json({
      success: true,
      message: "Account updated successfully",
      user: {
        id: user._id,
        name: user.name,
        email: user.email,
        role: user.role,
        customerType: user.customerType || "individual",
        phone: user.phone || "",
        companyName: user.companyName || "",
        address: user.address || "",
        gstNumber: user.gstNumber || "",
        isEmailVerified: user.isEmailVerified,
        createdAt: user.createdAt,
      },
    });
  }
);

// ==========================================
// CHANGE PASSWORD
// ==========================================

export const changePassword = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?._id;

    const { currentPassword, newPassword, confirmPassword } = req.body;

    if (!userId) {
      res.status(401);
      throw new Error("Not authorized");
    }

    if (!currentPassword || !newPassword || !confirmPassword) {
      res.status(400);
      throw new Error("All password fields are required");
    }

    if (newPassword !== confirmPassword) {
      res.status(400);
      throw new Error("New passwords do not match");
    }

    if (newPassword.length < 8) {
      res.status(400);
      throw new Error("Password must be at least 8 characters");
    }

    await changePasswordService(
      String(userId),
      currentPassword,
      newPassword
    );

    res.status(200).json({
      success: true,
      message: "Password changed successfully",
    });
  }
);


// ==========================================
// REQUEST EMAIL CHANGE OTP
// ==========================================

export const requestEmailChangeOTP = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?._id;
    const { newEmail } = req.body;

    if (!userId) {
      res.status(401);
      throw new Error("Not authorized.");
    }

    if (!newEmail?.trim()) {
      res.status(400);
      throw new Error("New email address is required.");
    }

    const result = await requestEmailChangeService(
      String(userId),
      newEmail
    );

    res.status(200).json({
      success: true,
      message: result.message,
      email: result.email,
      expiresIn: result.expiresIn,
      resendAfter: result.resendAfter,
    });
  }
);

// ==========================================
// VERIFY EMAIL CHANGE OTP
// ==========================================

export const verifyEmailChangeOTP = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?._id;
    const { newEmail, otp } = req.body;

    if (!userId) {
      res.status(401);
      throw new Error("Not authorized.");
    }

    if (!newEmail?.trim() || !otp) {
      res.status(400);
      throw new Error("New email address and OTP are required.");
    }

    const result = await verifyEmailChangeService(
      String(userId),
      newEmail,
      otp
    );

    res.status(200).json({
      success: true,
      message: result.message,
      email: result.email,
    });
  }
);
