
import { Request, Response } from "express";
import asyncHandler from "express-async-handler";

import {
  createOrderService,
  getUserOrdersService,
  getAllOrdersService,
  updateOrderStatusService,
  getOrderByIdService,
  getOrderTimelineService,
  getAdminDashboardService,
} from "../services/orderService";

export const createOrder = asyncHandler(async (req: any, res: Response) => {
  const designFile = req.file ? req.file.filename : null;

  const order = await createOrderService({
    ...req.body,
    designFile,
    user: req.user._id,
  });

  res.status(201).json({
    message: "Order created successfully",
    order,
  });
});

// Get logged-in customer's orders
export const getUserOrders = asyncHandler(async (req: any, res: Response) => {
  const orders = await getUserOrdersService(String(req.user._id));
  res.json(orders);
});

// Get all orders (Admin)
export const getAllOrders = asyncHandler(async (_req: Request, res: Response) => {
  const orders = await getAllOrdersService();
  res.json(orders);
});

// Update order status (Admin)
export const updateOrderStatus = asyncHandler(async (req: Request, res: Response) => {
  const id = req.params.id as string;
  const { status } = req.body;

  const order = await updateOrderStatusService(id, status);

  res.json({
    message: "Order status updated",
    order,
  });
});

// Get individual order (Customer owner or Admin)
export const getOrderById = asyncHandler(async (req: any, res: Response) => {
  const order = await getOrderByIdService(
    String(req.params.id),
    String(req.user._id),
    req.user.role === "admin"
  );

  res.json(order);
});

// Get order timeline (Customer owner or Admin)
export const getOrderTimeline = asyncHandler(async (req: any, res: Response) => {
  const timeline = await getOrderTimelineService(
    String(req.params.id),
    String(req.user._id),
    req.user.role === "admin"
  );

  res.json(timeline);
});

// Admin dashboard
export const getAdminDashboard = asyncHandler(async (_req: Request, res: Response) => {
  const dashboard = await getAdminDashboardService();

  res.json({
    message: "Dashboard data fetched successfully",
    dashboard,
  });
});
