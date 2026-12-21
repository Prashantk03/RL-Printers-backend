
import { Request, Response } from "express";
import asyncHandler from "express-async-handler";

import { getCustomerDashboardService } from "../services/customerDashboardService";

export const getCustomerDashboard = asyncHandler(
  async (req: Request, res: Response) => {
    const userId = (req as any).user?._id;

    if (!userId) {
      res.status(401);
      throw new Error("Not authorized");
    }

    const dashboardData = await getCustomerDashboardService(
      userId.toString()
    );

    res.status(200).json({
      success: true,
      data: dashboardData,
    });
  }
);
