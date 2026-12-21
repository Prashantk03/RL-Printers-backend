
import mongoose, { Schema, Document } from "mongoose";

export interface IOrderItem {
  description: string;
  quantity: number;
  unit: string;
  unitPrice: number;
  amount: number;
}

export interface IOrder extends Document {
  user: mongoose.Types.ObjectId;

  // Existing order fields
  printingType: string;
  width?: number;
  height?: number;
  unit?: string;
  quantity: number;
  designFile?: string;
  price?: number;
  message?: string;

  // New quotation-based order fields
  quotationId?: mongoose.Types.ObjectId;
  items?: IOrderItem[];
  totalAmount?: number;

  status: "Pending" | "Processing" | "Printing" | "Completed" | "Cancelled";
}

const OrderItemSchema = new Schema<IOrderItem>(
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
  { _id: false }
);

const OrderSchema: Schema = new Schema(
  {
    user: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "User",
      required: true,
    },

    // Existing fields
    printingType: {
      type: String,
      required: true,
    },

    width: Number,
    height: Number,

    unit: {
      type: String,
      enum: ["inch", "cm", "ft", "m"],
    },

    quantity: {
      type: Number,
      required: true,
    },

    designFile: {
      type: String,
      default: null,
    },

    message: {
      type: String,
    },

    price: {
      type: Number,
      default: null,
    },

    // New quotation reference
    quotationId: {
      type: mongoose.Schema.Types.ObjectId,
      ref: "Quotation",
    },

    // Items copied from the accepted quotation
    items: {
      type: [OrderItemSchema],
      default: undefined,
    },

    // Final quotation amount
    totalAmount: {
      type: Number,
      min: 0,
    },

    status: {
      type: String,
      enum: ["Pending", "Processing", "Printing", "Completed", "Cancelled"],
      default: "Pending",
    },
  },
  { timestamps: true }
);

export default mongoose.model<IOrder>("Order", OrderSchema);
