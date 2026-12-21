
import { Request, Response } from "express";
import asyncHandler from "express-async-handler";

import {
  getCustomersService,
  getCustomerByIdService,
  getCustomerStatsService,
} from "../services/customerService";

export const getCustomers = asyncHandler(
  async (req: Request, res: Response) => {
    const search = String(req.query.search || "");
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(
      100,
      Math.max(1, Number(req.query.limit) || 10)
    );

    const result = await getCustomersService(
      search,
      page,
      limit
    );

    res.json(result);
  }
);

export const getCustomerById = asyncHandler(
  async (req: Request, res: Response) => {
    const result = await getCustomerByIdService(req.params.id as string);

    res.json(result);
  }
);

export const getCustomerStats = asyncHandler(
  async (_req: Request, res: Response) => {
    const stats = await getCustomerStatsService();

    res.json(stats);
  }
);
