
import Order from "../models/Order";
import { ORDER_TIMELINE } from "../utils/orderTimeline";

export const createOrderService = async (data: any) => {
  const order = await Order.create(data);
  return order;
};

// Get logged-in customer's orders
export const getUserOrdersService = async (userId: string) => {
  return Order.find({ user: userId })
    .populate("quotationId", "quotationNumber")
    .sort({ createdAt: -1 });
};

// Get all orders (Admin)
export const getAllOrdersService = async () => {
  return Order.find()
    .populate("user", "name email")
    .populate("quotationId", "quotationNumber")
    .sort({ createdAt: -1 });
};

// Update order status (Admin)
export const updateOrderStatusService = async (
  orderId: string,
  status:
    | "Pending"
    | "Processing"
    | "Printing"
    | "Completed"
    | "Cancelled"
) => {
  const order = await Order.findById(orderId);

  if (!order) {
    throw new Error("Order not found");
  }

  order.status = status;
  await order.save();

  return order;
};

// Get individual order with ownership verification
export const getOrderByIdService = async (
  orderId: string,
  userId: string,
  isAdmin: boolean = false
) => {
  const filter: any = { _id: orderId };

  if (!isAdmin) {
    filter.user = userId;
  }

  const order = await Order.findOne(filter)
    .populate("user", "name email")
    .populate("quotationId", "quotationNumber");

  if (!order) {
    throw new Error("Order not found");
  }

  return order;
};

// Get order timeline with ownership verification
export const getOrderTimelineService = async (
  orderId: string,
  userId: string,
  isAdmin: boolean = false
) => {
  const filter: any = { _id: orderId };

  if (!isAdmin) {
    filter.user = userId;
  }

  const order = await Order.findOne(filter);

  if (!order) {
    throw new Error("Order not found");
  }

  const isCancelled = order.status === "Cancelled";

  const currentIndex = ORDER_TIMELINE.indexOf(
    order.status as (typeof ORDER_TIMELINE)[number]
  );

  const timeline = ORDER_TIMELINE.map((step, index) => ({
    step,
    completed: !isCancelled && index <= currentIndex,
  }));

  return {
    orderId: order._id,
    currentStatus: order.status,
    isCancelled,
    timeline,
  };
};

// Admin dashboard statistics
export const getAdminDashboardService = async () => {
  const [
    totalOrders,
    pendingOrders,
    processingOrders,
    printingOrders,
    completedOrders,
    cancelledOrders,
    recentOrders,
  ] = await Promise.all([
    Order.countDocuments(),
    Order.countDocuments({ status: "Pending" }),
    Order.countDocuments({ status: "Processing" }),
    Order.countDocuments({ status: "Printing" }),
    Order.countDocuments({ status: "Completed" }),
    Order.countDocuments({ status: "Cancelled" }),

    Order.find()
      .populate("user", "name email")
      .populate("quotationId", "quotationNumber")
      .sort({ createdAt: -1 })
      .limit(5),
  ]);

  return {
    stats: {
      totalOrders,
      pendingOrders,
      processingOrders,
      printingOrders,
      completedOrders,
      cancelledOrders,
    },
    recentOrders,
  };
};
