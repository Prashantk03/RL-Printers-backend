
import mongoose, { Schema, Document } from "mongoose";

export interface ISettings extends Document {
  key: string;

  business: {
    name: string;
    email: string;
    phone: string;
    website: string;
    address: string;
    logo: string;
  };

  orderPreferences: {
    measurementUnit: "inch" | "cm" | "ft" | "m";
    defaultOrderStatus:
      | "Pending"
      | "Processing"
      | "Printing";
  };

  notifications: {
    newOrders: boolean;
    orderUpdates: boolean;
    newCustomers: boolean;
    emailNotifications: boolean;
  };

  updatedBy?: mongoose.Types.ObjectId;
}

const SettingsSchema: Schema = new Schema(
  {
    key: {
      type: String,
      default: "global",
      unique: true,
      required: true,
    },

    business: {
      name: {
        type: String,
        default: "RL Printers",
        trim: true,
      },

      email: {
        type: String,
        default: "",
        trim: true,
      },

      phone: {
        type: String,
        default: "",
        trim: true,
      },

      website: {
        type: String,
        default: "",
        trim: true,
      },

      address: {
        type: String,
        default: "",
        trim: true,
      },

      logo: {
        type: String,
        default: "",
      },
    },

    orderPreferences: {
      measurementUnit: {
        type: String,
        enum: ["inch", "cm", "ft", "m"],
        default: "inch",
      },

      defaultOrderStatus: {
        type: String,
        enum: ["Pending", "Processing", "Printing"],
        default: "Pending",
      },
    },

    notifications: {
      newOrders: {
        type: Boolean,
        default: true,
      },

      orderUpdates: {
        type: Boolean,
        default: true,
      },

      newCustomers: {
        type: Boolean,
        default: true,
      },

      emailNotifications: {
        type: Boolean,
        default: true,
      },
    },

    updatedBy: {
      type: Schema.Types.ObjectId,
      ref: "User",
      default: null,
    },
  },
  {
    timestamps: true,
  }
);

const Settings = mongoose.model<ISettings>(
  "Settings",
  SettingsSchema
);

export default Settings;
