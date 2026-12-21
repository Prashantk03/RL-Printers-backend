import mongoose, { Schema, Document } from "mongoose";

export type QuotationStatus =
  | "Draft"
  | "Sent"
  | "Accepted"
  | "Rejected"
  | "Expired";

export interface IQuotationItem {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
}

export interface IQuotation extends Document {
  quotationNumber: string;

  enquiryId: mongoose.Types.ObjectId;
  customerId: mongoose.Types.ObjectId | null;

  customerDetails: {
    name: string;
    email: string;
    phone: string;
    companyName?: string;
  };

  items: IQuotationItem[];

  subtotal: number;
  discount: number;
  taxableAmount: number;

  gstRate: number;
  gstAmount: number;
  grandTotal: number;

  validUntil: Date;
  status: QuotationStatus;
  
  termsAndConditions?: string;
  adminNotes?: string;
  
  sentAt?: Date;
  respondedAt?: Date;
  
  orderId?: mongoose.Types.ObjectId | null;
  
  createdAt: Date;
  updatedAt: Date;
}

const QuotationItemSchema = new Schema(
  {
    description: {
      type: String,
      required: true,
      trim: true,
    },
    quantity: {
      type: Number,
      required: true,
      min: 0.01,
    },
    unit: {
      type: String,
      default: "piece",
      trim: true,
    },
    unitPrice: {
      type: Number,
      required: true,
      min: 0,
    },
    amount: {
      type: Number,
      required: true,
      min: 0,
    },
  },
  { _id: false },
);

const QuotationSchema: Schema = new Schema(
  {
    quotationNumber: {
      type: String,
      required: true,
      unique: true,
      trim: true,
    },

    enquiryId: {
      type: Schema.Types.ObjectId,
      ref: "Enquiry",
      required: true,
    },

    customerId: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },

    customerDetails: {
      name: { type: String, required: true, trim: true },
      email: { type: String, required: true, trim: true },
      phone: { type: String, required: true, trim: true },
      companyName: { type: String, trim: true },
    },

    items: {
      type: [QuotationItemSchema],
      required: true,
      validate: {
        validator: (items: IQuotationItem[]) => items.length > 0,
        message: "A quotation must contain at least one item.",
      },
    },

    subtotal: {
      type: Number,
      required: true,
      min: 0,
    },

    discount: {
      type: Number,
      default: 0,
      min: 0,
    },

    taxableAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    gstRate: {
      type: Number,
      required: true,
      min: 0,
      max: 100,
    },

    gstAmount: {
      type: Number,
      required: true,
      min: 0,
    },

    grandTotal: {
      type: Number,
      required: true,
      min: 0,
    },

    validUntil: {
      type: Date,
      required: true,
    },

    status: {
      type: String,
      enum: ["Draft", "Sent", "Accepted", "Rejected", "Expired"],
      default: "Draft",
    },

    termsAndConditions: {
      type: String,
      trim: true,
    },

    adminNotes: {
      type: String,
      trim: true,
    },

    sentAt: Date,
    respondedAt: Date,

    orderId: {
      type: Schema.Types.ObjectId,
      ref: "Order",
      default: null,
    },
  },
  { timestamps: true },
);

QuotationSchema.index({ enquiryId: 1, createdAt: -1 });
QuotationSchema.index({ status: 1, createdAt: -1 });

const Quotation = mongoose.model<IQuotation>("Quotation", QuotationSchema);

export default Quotation;
