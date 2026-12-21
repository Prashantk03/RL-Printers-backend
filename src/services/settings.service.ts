import Settings from "../models/Settings";
import { ISettings } from "../models/Settings";

export const getSettings = async () => {
  let settings = await Settings.findOne({ key: "global" });

  // Create default settings if none exist
  if (!settings) {
    settings = await Settings.create({
      key: "global",
    });
  }

  return settings;
};


export const updateSettings = async (
  data: Partial<ISettings>,
  adminId: string
) => {
  const updateFields: Record<string, unknown> = {};

  if (data.business) {
    Object.entries(data.business).forEach(([key, value]) => {
      updateFields[`business.${key}`] = value;
    });
  }

  if (data.orderPreferences) {
    Object.entries(data.orderPreferences).forEach(([key, value]) => {
      updateFields[`orderPreferences.${key}`] = value;
    });
  }

  if (data.notifications) {
    Object.entries(data.notifications).forEach(([key, value]) => {
      updateFields[`notifications.${key}`] = value;
    });
  }

  updateFields.updatedBy = adminId;

  const settings = await Settings.findOneAndUpdate(
    { key: "global" },
    { $set: updateFields },
    {
      new: true,
      upsert: true,
      runValidators: true,
      setDefaultsOnInsert: true,
    }
  );

  return settings;
};
