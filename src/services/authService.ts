
import mongoose from "mongoose";
import User from "../models/User";
import bcrypt from "bcryptjs";

import {
  sendEmailOTPService,
  verifyEmailOTPService,
} from "./emailOtpService";

//*********Register User*********/
export const registerUserService = async (
  name: string,
  email: string,
  password: string
) => {
  const normalizedEmail = email.trim().toLowerCase();

  if (!name?.trim() || !normalizedEmail || !password) {
    throw new Error("Name, email and password are required.");
  }

  if (password.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail,
  });

  if (existingUser) {
    if (existingUser.isEmailVerified) {
      throw new Error("An account with this email already exists.");
    }

    await sendEmailOTPService(
      normalizedEmail,
      "registration",
      existingUser._id.toString()
    );

    return existingUser;
  }

  const hashedPassword = await bcrypt.hash(password, 10);

  const user = await User.create({
    name: name.trim(),
    email: normalizedEmail,
    password: hashedPassword,
    isEmailVerified: false,
  });

  await sendEmailOTPService(
    normalizedEmail,
    "registration",
    user._id.toString()
  );

  return user;
};

//**************Verify Registration OTP**********/
export const verifyRegistrationOTPService = async (
  email: string,
  otp: string
) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user) {
    throw new Error("Registration not found. Please register again.");
  }

  if (user.isEmailVerified) {
    throw new Error("This email address is already verified.");
  }

  const verifiedOTP = await verifyEmailOTPService(
  normalizedEmail,
  otp,
  "registration",
  undefined,
  user._id.toString()
);

  if (
    verifiedOTP.userId &&
    verifiedOTP.userId.toString() !== user._id.toString()
  ) {
    throw new Error("Invalid verification request.");
  }

  user.isEmailVerified = true;
  user.emailVerifiedAt = new Date();

  await user.save();

  return user;
};

//**************Login User**********/
export const loginUserService = async (
  email: string,
  password: string
) => {
  const normalizedEmail = email.trim().toLowerCase();

  const user = await User.findOne({
    email: normalizedEmail,
  });

  if (!user) {
    throw new Error("Invalid credentials");
  }

  const isMatch = await bcrypt.compare(password, user.password);

  if (!isMatch) {
    throw new Error("Invalid credentials");
  }

  if (!user.isEmailVerified) {
    throw new Error(
      "Please verify your email address before logging in."
    );
  }

  return user;
};

//***********Change Password***********/
export const changePasswordService = async (
  userId: string,
  currentPassword: string,
  newPassword: string
) => {
  const user = await User.findById(userId);

  if (!user) {
    throw new Error("User not found");
  }

  const isMatch = await bcrypt.compare(
    currentPassword,
    user.password
  );

  if (!isMatch) {
    throw new Error("Current password is incorrect");
  }

  if (newPassword.length < 8) {
    throw new Error("Password must be at least 8 characters.");
  }

  const hashedPassword = await bcrypt.hash(newPassword, 10);

  user.password = hashedPassword;
  await user.save();

  return true;
};

//***********Request Email Change OTP***********/
export const requestEmailChangeService = async (
  userId: string,
  newEmail: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const normalizedEmail = newEmail.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Please provide a valid email address.");
  }

  const currentUser = await User.findById(userId);

  if (!currentUser) {
    throw new Error("User not found.");
  }

  if (currentUser.email === normalizedEmail) {
    throw new Error("This is already your current email address.");
  }

  const existingUser = await User.findOne({
    email: normalizedEmail,
    _id: { $ne: currentUser._id },
  });

  if (existingUser) {
    throw new Error("This email address is already registered.");
  }

  await sendEmailOTPService(
    normalizedEmail,
    "email-change",
    currentUser._id.toString()
  );

  return {
    success: true,
    email: normalizedEmail,
    message: "Verification OTP sent to your new email address.",
    expiresIn: 300,
    resendAfter: 60,
  };
};

//***********Verify Email Change OTP***********/
export const verifyEmailChangeService = async (
  userId: string,
  newEmail: string,
  otp: string
) => {
  if (!mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const normalizedEmail = newEmail.trim().toLowerCase();

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Please provide a valid email address.");
  }

  const session = await mongoose.startSession();

  let updatedEmail = "";

  try {
    await session.withTransaction(async () => {
      // Check that the authenticated account still exists.
      const user = await User.findById(userId).session(session);

      if (!user) {
        throw new Error("User not found.");
      }

      if (user.email === normalizedEmail) {
        throw new Error("This is already your current email address.");
      }

      // Check for an existing account inside the transaction too.
      const existingUser = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: user._id },
      }).session(session);

      if (existingUser) {
        throw new Error("This email address is already registered.");
      }

      // Verify and consume only an OTP belonging to this user.
      const verifiedOTP = await verifyEmailOTPService(
        normalizedEmail,
        otp,
        "email-change",
        session,
        userId
      );

      if (
        verifiedOTP.userId?.toString() !== user._id.toString()
      ) {
        throw new Error("Invalid email verification request.");
      }

      // Update the account in the same transaction as OTP consumption.
      user.email = normalizedEmail;
      user.isEmailVerified = true;
      user.emailVerifiedAt = new Date();

      await user.save({ session });

      updatedEmail = user.email;
    });
  } catch (error: unknown) {
    // Translate MongoDB's unique-index conflict into a clear message.
    if (
      error &&
      typeof error === "object" &&
      "code" in error &&
      error.code === 11000
    ) {
      throw new Error("This email address is already registered.");
    }

    throw error;
  } finally {
    await session.endSession();
  }

  return {
    success: true,
    email: updatedEmail,
    message: "Email address updated and verified successfully.",
  };
};
