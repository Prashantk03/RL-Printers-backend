
import mongoose, { Schema, Document } from "mongoose";

export type EnquiryStatus =
  | "New"
  | "In Progress"
  | "Quoted"
  | "Converted"
  | "Closed";

export interface IEnquiryAttachment {
  url: string;
  publicId: string;
  originalName: string;
  format: string;
  resourceType: string;
}

export interface IEnquiry extends Document {
  customerId: mongoose.Types.ObjectId | null;

  customerName: string;
  email: string;
  phone: string;
  companyName?: string;

  service: string;
  quantity?: number;
  selectedSize?: string;
  width?: number;
  height?: number;
  measurementUnit?: "inch" | "cm" | "ft" | "m";
  material?: string;

  description: string;
  attachments: string[];
  attachmentDetails: IEnquiryAttachment[];

  status: EnquiryStatus;
  adminNotes?: string;
}

const AttachmentSchema = new Schema<IEnquiryAttachment>(
  {
    url: { type: String, required: true },
    publicId: { type: String, required: true },
    originalName: { type: String, required: true },
    format: { type: String, required: true },
    resourceType: { type: String, required: true },
  },
  { _id: false }
);

const EnquirySchema: Schema = new Schema(
  {
    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    customerName: {
      type: String,
      required: true,
      trim: true,
    },

    email: {
      type: String,
      required: true,
      trim: true,
      lowercase: true,
    },

    phone: {
      type: String,
      required: true,
      trim: true,
    },

    companyName: {
      type: String,
      trim: true,
    },

    service: {
      type: String,
      required: true,
      trim: true,
    },

    quantity: {
      type: Number,
      min: 1,
    },

    selectedSize: {
      type: String,
      trim: true,
    },

    width: {
      type: Number,
      min: 0,
    },

    height: {
      type: Number,
      min: 0,
    },

    measurementUnit: {
      type: String,
      enum: ["inch", "cm", "ft", "m"],
      default: "inch",
    },

    material: {
      type: String,
      trim: true,
    },

    description: {
      type: String,
      required: true,
      trim: true,
    },

    attachments: {
      type: [String],
      default: [],
    },

    attachmentDetails: {
      type: [AttachmentSchema],
      default: [],
    },

    status: {
      type: String,
      enum: ["New", "In Progress", "Quoted", "Converted", "Closed"],
      default: "New",
    },

    adminNotes: {
      type: String,
      trim: true,
    },
  },
  {
    timestamps: true,
  }
);

const Enquiries = mongoose.model<IEnquiry>("Enquiry", EnquirySchema);

export default Enquiries;
