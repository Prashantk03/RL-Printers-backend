
import mongoose, { Schema, Document } from "mongoose";

export interface IEmailOTP extends Document {
  email: string;
  otpHash: string;
  purpose: "registration" | "email-change";
  userId?: mongoose.Types.ObjectId | null;
  expiresAt: Date;
  attempts: number;
  lastSentAt: Date;
  createdAt: Date;
}

const EmailOTPSchema = new Schema<IEmailOTP>(
  {
    email: {
      type: String,
      required: true,
      lowercase: true,
      trim: true,
    },
    otpHash: {
      type: String,
      required: true,
    },
    purpose: {
      type: String,
      enum: ["registration", "email-change"],
      required: true,
    },
    userId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
    expiresAt: {
      type: Date,
      required: true,
    },
    attempts: {
      type: Number,
      default: 0,
    },
    lastSentAt: {
      type: Date,
      default: Date.now,
    },
  },
  {
    timestamps: true,
  }
);

// Automatically remove expired OTP records.
EmailOTPSchema.index(
  { expiresAt: 1 },
  { expireAfterSeconds: 0 }
);

// One active OTP record per email and purpose.
EmailOTPSchema.index(
  { email: 1, purpose: 1 },
  { unique: true }
);

export default mongoose.model<IEmailOTP>("EmailOTP", EmailOTPSchema);
