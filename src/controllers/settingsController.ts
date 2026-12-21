import { Request, Response, NextFunction } from "express";
import { getSettings, updateSettings } from "../services/settings.service";

export const fetchSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await getSettings();

    res.status(200).json({
      success: true,
      data: {
        business: settings.business,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const fetchAdminSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const settings = await getSettings();

    res.status(200).json({
      success: true,
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};

export const saveSettings = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const adminId = (req as any).user?.id;

    if (!adminId) {
      res.status(401).json({
        success: false,
        message: "Unauthorized",
      });
      return;
    }

    const settings = await updateSettings(req.body, adminId);

    res.status(200).json({
      success: true,
      message: "Settings updated successfully",
      data: settings,
    });
  } catch (error) {
    next(error);
  }
};
