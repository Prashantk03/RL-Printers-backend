import crypto from "crypto";
import mongoose from "mongoose";

import EmailOTP from "../models/EmailOTP";
import { sendEmail } from "./emailService";

type OTPPurpose = "registration" | "email-change";

const OTP_EXPIRY_MINUTES = 5;
const RESEND_COOLDOWN_SECONDS = 60;
const MAX_OTP_ATTEMPTS = 5;

const normalizeEmail = (email: string) => email.trim().toLowerCase();

const getOTPSecret = () => {
  const secret = process.env.OTP_SECRET || process.env.JWT_SECRET;

  if (!secret) {
    throw new Error("OTP_SECRET or JWT_SECRET must be configured.");
  }

  return secret;
};

const generateOTP = () => crypto.randomInt(100000, 1000000).toString();

const hashOTP = (otp: string) =>
  crypto.createHmac("sha256", getOTPSecret()).update(otp).digest("hex");

const compareOTP = (otp: string, storedHash: string) => {
  try {
    const submittedHash = Buffer.from(hashOTP(otp), "hex");
    const savedHash = Buffer.from(storedHash, "hex");

    return (
      submittedHash.length === savedHash.length &&
      submittedHash.length > 0 &&
      crypto.timingSafeEqual(submittedHash, savedHash)
    );
  } catch {
    return false;
  }
};

const sendOTPEmail = async (
  email: string,
  otp: string,
  purpose: OTPPurpose,
) => {
  const isRegistration = purpose === "registration";

  const subject = isRegistration
    ? "Verify your email - RL Printers"
    : "Verify your new email address - RL Printers";

  const heading = isRegistration
    ? "Verify Your Email Address"
    : "Confirm Your New Email Address";

  const description = isRegistration
    ? "Use the verification code below to complete your RL Printers registration."
    : "Use the verification code below to verify your new email address.";

  const htmlContent = `
    <!DOCTYPE html>
    <html>
      <head>
        <meta charset="UTF-8" />
        <meta name="viewport" content="width=device-width, initial-scale=1.0" />
      </head>

      <body style="margin:0;padding:30px 10px;background:#f4f4f8;font-family:Arial,sans-serif;">
        <div style="max-width:520px;margin:auto;background:#ffffff;border-radius:12px;overflow:hidden;">

          <div style="background:#37317F;padding:25px;text-align:center;">
            <h1 style="margin:0;color:#ffffff;font-size:25px;">
              RL Printers
            </h1>
            <p style="margin:8px 0 0;color:#e5e3ff;font-size:13px;">
              Printing Solutions You Can Trust
            </p>
          </div>

          <div style="padding:35px 25px;text-align:center;">
            <h2 style="color:#222222;font-size:22px;">
              ${heading}
            </h2>

            <p style="color:#666666;font-size:15px;line-height:1.6;">
              ${description}
            </p>

            <div style="margin:30px 0;padding:20px;background:#f4f3fb;border-radius:10px;">
              <p style="margin:0 0 10px;color:#666666;font-size:12px;">
                YOUR VERIFICATION CODE
              </p>

              <h1 style="margin:0;color:#37317F;font-size:36px;letter-spacing:9px;">
                ${otp}
              </h1>
            </div>

            <p style="color:#666666;font-size:14px;">
              This code expires in <strong>5 minutes</strong>.
            </p>

            <p style="color:#999999;font-size:12px;line-height:1.6;">
              If you did not request this code, you can safely ignore this email.
              Never share your verification code with anyone.
            </p>
          </div>

          <div style="padding:18px;background:#f8f8fa;text-align:center;">
            <p style="margin:0;color:#999999;font-size:12px;">
              © ${new Date().getFullYear()} RL Printers. All rights reserved.
            </p>
          </div>

        </div>
      </body>
    </html>
  `;

  const textContent = `
RL Printers - ${heading}

${description}

Your verification code is: ${otp}

This code expires in 5 minutes.

If you did not request this code, ignore this email.
Never share your verification code with anyone.
  `;

  await sendEmail({
    to: email,
    subject,
    htmlContent,
    textContent,
  });
};

const throwCooldownError = (lastSentAt: Date): never => {
  const elapsedSeconds = (Date.now() - lastSentAt.getTime()) / 1000;

  const remainingSeconds = Math.ceil(RESEND_COOLDOWN_SECONDS - elapsedSeconds);

  throw new Error(
    `Please wait ${Math.max(1, remainingSeconds)} seconds before requesting another OTP.`,
  );
};

// Generate and send OTP.
export const sendEmailOTPService = async (
  email: string,
  purpose: OTPPurpose,
  userId?: string,
) => {
  const normalizedEmail = normalizeEmail(email);

  if (!normalizedEmail) {
    throw new Error("Email address is required.");
  }

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(normalizedEmail)) {
    throw new Error("Please provide a valid email address.");
  }

  if (userId && !mongoose.Types.ObjectId.isValid(userId)) {
    throw new Error("Invalid user ID.");
  }

  const now = new Date();
  const cooldownCutoff = new Date(
    now.getTime() - RESEND_COOLDOWN_SECONDS * 1000,
  );

  const otp = generateOTP();
  const otpHash = hashOTP(otp);

  const expiresAt = new Date(now.getTime() + OTP_EXPIRY_MINUTES * 60 * 1000);

  const existingOTP = await EmailOTP.findOne({
    email: normalizedEmail,
    purpose,
  });

  let otpRecord;
  let previousData: {
    otpHash: string;
    expiresAt: Date;
    attempts: number;
    lastSentAt: Date;
    userId: mongoose.Types.ObjectId | null;
  } | null = null;

  let isNewRecord = false;

  if (existingOTP) {
    if (existingOTP.lastSentAt > cooldownCutoff) {
      throwCooldownError(existingOTP.lastSentAt);
    }

    previousData = {
      otpHash: existingOTP.otpHash,
      expiresAt: existingOTP.expiresAt,
      attempts: existingOTP.attempts,
      lastSentAt: existingOTP.lastSentAt,
      userId: existingOTP.userId ?? null,
    };

    // Atomic update prevents concurrent resend requests.
    otpRecord = await EmailOTP.findOneAndUpdate(
      {
        _id: existingOTP._id,
        lastSentAt: { $lte: cooldownCutoff },
      },
      {
        $set: {
          otpHash,
          expiresAt,
          attempts: 0,
          lastSentAt: now,
          userId: userId ? new mongoose.Types.ObjectId(userId) : null,
        },
      },
      { new: true },
    );

    if (!otpRecord) {
      const latestOTP = await EmailOTP.findById(existingOTP._id);

      if (latestOTP) {
        throwCooldownError(latestOTP.lastSentAt);
      }

      throw new Error("Unable to generate OTP. Please try again.");
    }
  } else {
    try {
      otpRecord = await EmailOTP.create({
        email: normalizedEmail,
        otpHash,
        purpose,
        userId: userId ? new mongoose.Types.ObjectId(userId) : null,
        expiresAt,
        attempts: 0,
        lastSentAt: now,
      });

      isNewRecord = true;
    } catch (error: unknown) {
      // Another request may have created the record simultaneously.
      if (
        error &&
        typeof error === "object" &&
        "code" in error &&
        error.code === 11000
      ) {
        const latestOTP = await EmailOTP.findOne({
          email: normalizedEmail,
          purpose,
        });

        if (latestOTP) {
          throwCooldownError(latestOTP.lastSentAt);
        }
      }

      throw error;
    }
  }

  try {
    await sendOTPEmail(normalizedEmail, otp, purpose);
  } catch (error) {
    // Restore the previous valid OTP if email delivery fails.
    if (isNewRecord) {
      await EmailOTP.deleteOne({
        _id: otpRecord._id,
        otpHash,
      });
    } else if (previousData) {
      await EmailOTP.updateOne(
        {
          _id: otpRecord._id,
          otpHash,
        },
        {
          $set: previousData,
        },
      );
    }

    throw error;
  }

  return {
    success: true,
    message: "Verification OTP sent successfully.",
    expiresIn: OTP_EXPIRY_MINUTES * 60,
    resendAfter: RESEND_COOLDOWN_SECONDS,
  };
};

// Verify OTP with atomic attempt counting and single-use protection.

export const verifyEmailOTPService = async (
  email: string,
  otp: string,
  purpose: OTPPurpose,
  session?: mongoose.ClientSession,
  expectedUserId?: string
) => {
  const normalizedEmail = normalizeEmail(email);

if (!mongoose.Types.ObjectId.isValid(expectedUserId ?? "")) {
  throw new Error("Valid user verification context is required.");
}

if (!/^\d{6}$/.test(otp)) {
    throw new Error("Please enter a valid 6-digit OTP.");
  }

  const filter: Record<string, unknown> = {
    email: normalizedEmail,
    purpose,
  };

  filter.userId = new mongoose.Types.ObjectId(expectedUserId!);

  const query = EmailOTP.findOne(filter);

  if (session) {
    query.session(session);
  }

  const otpRecord = await query;

  if (!otpRecord) {
    throw new Error("OTP not found or verification request is invalid.");
  }

  const now = new Date();

  if (otpRecord.expiresAt.getTime() <= now.getTime()) {
    if (!session) {
      await EmailOTP.deleteOne({
        _id: otpRecord._id,
        expiresAt: { $lte: now },
      });
    }

    throw new Error("OTP has expired. Please request a new one.");
  }

  if (otpRecord.attempts >= MAX_OTP_ATTEMPTS) {
    if (!session) {
      await EmailOTP.deleteOne({ _id: otpRecord._id });
    }

    throw new Error(
      "Maximum verification attempts reached. Request a new OTP."
    );
  }

  const isCorrect = compareOTP(otp, otpRecord.otpHash);

  if (!isCorrect) {
    // Keep incorrect-attempt counting outside the transaction.
    // Otherwise throwing below would roll back the attempt counter.
    const updatedOTP = await EmailOTP.findOneAndUpdate(
      {
        _id: otpRecord._id,
        otpHash: otpRecord.otpHash,
        expiresAt: { $gt: now },
        attempts: { $lt: MAX_OTP_ATTEMPTS },
      },
      {
        $inc: { attempts: 1 },
      },
      { new: true }
    );

    if (!updatedOTP) {
      throw new Error(
        "OTP is no longer valid. Please request a new one."
      );
    }

    const remainingAttempts =
      MAX_OTP_ATTEMPTS - updatedOTP.attempts;

    if (remainingAttempts <= 0) {
      await EmailOTP.deleteOne({
        _id: updatedOTP._id,
        attempts: { $gte: MAX_OTP_ATTEMPTS },
      });

      throw new Error(
        "Maximum verification attempts reached. Request a new OTP."
      );
    }

    throw new Error(
      `Incorrect OTP. ${remainingAttempts} attempt(s) remaining.`
    );
  }

  // Atomically consume the correct OTP.
  // When a session is supplied, deletion participates in the transaction.
  const consumeQuery = EmailOTP.findOneAndDelete({
    _id: otpRecord._id,
    email: normalizedEmail,
    purpose,
    otpHash: otpRecord.otpHash,
    expiresAt: { $gt: now },
    attempts: { $lt: MAX_OTP_ATTEMPTS },
    userId: new mongoose.Types.ObjectId(expectedUserId!),
  });

  if (session) {
    consumeQuery.session(session);
  }

  const consumedOTP = await consumeQuery;

  if (!consumedOTP) {
    throw new Error(
      "This OTP has already been used or is no longer valid."
    );
  }

  return {
    email: consumedOTP.email,
    purpose: consumedOTP.purpose,
    userId: consumedOTP.userId,
  };
};

