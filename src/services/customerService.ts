import User from "../models/User";
import Order from "../models/Order";
import mongoose from "mongoose";

export const getCustomersService = async (
  search: string,
  page: number,
  limit: number,
) => {
  const filter: any = { role: "user" };

  if (search.trim()) {
    const safeSearch = search.trim().replace(/[.*+?^${}()|[\]\\]/g, "\\$&");

    const searchConditions: any[] = [
      { name: { $regex: safeSearch, $options: "i" } },
      { email: { $regex: safeSearch, $options: "i" } },
    ];

    // Search by exact MongoDB ObjectId
    if (/^[0-9a-fA-F]{24}$/.test(search.trim())) {
      searchConditions.push({
        _id: new mongoose.Types.ObjectId(search.trim()),
      });
    }

    filter.$or = searchConditions;
  }

  const skip = (page - 1) * limit;

  const [customers, totalCustomers] = await Promise.all([
    User.find(filter)
      .select("-password")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    User.countDocuments(filter),
  ]);

  const customerIds = customers.map((customer) => customer._id);

  const orderStats = await Order.aggregate([
    {
      $match: {
        user: { $in: customerIds },
      },
    },
    {
      $group: {
        _id: "$user",
        totalOrders: { $sum: 1 },
      },
    },
  ]);

  const orderCountMap = new Map(
    orderStats.map((item) => [item._id.toString(), item.totalOrders]),
  );

  const formattedCustomers = customers.map((customer) => ({
    ...customer,
    totalOrders: orderCountMap.get(customer._id.toString()) || 0,
  }));

  return {
    customers: formattedCustomers,
    pagination: {
      currentPage: page,
      totalPages: Math.ceil(totalCustomers / limit),
      totalCustomers,
      limit,
    },
  };
};

// Get individual customer details and order history
export const getCustomerByIdService = async (customerId: string) => {
  if (!mongoose.Types.ObjectId.isValid(customerId)) {
    throw new Error("Invalid customer ID");
  }

  const customer = await User.findOne({
    _id: customerId,
    role: "user",
  })
    .select("-password")
    .lean();

  if (!customer) {
    throw new Error("Customer not found");
  }

  const orders = await Order.find({ user: customerId })
    .sort({ createdAt: -1 })
    .lean();

  const totalOrders = orders.length;

  const statusCounts = {
    Pending: 0,
    Processing: 0,
    Printing: 0,
    Completed: 0,
    Cancelled: 0,
  };

  orders.forEach((order) => {
    if (order.status in statusCounts) {
      statusCounts[order.status as keyof typeof statusCounts]++;
    }
  });

  const totalSpent = orders.reduce((sum, order) => sum + (order.price || 0), 0);

  return {
    customer,
    stats: {
      totalOrders,
      totalSpent,
      statusCounts,
    },
    orders,
  };
};

// Customer dashboard statistics

export const getCustomerStatsService = async () => {
  const thirtyDaysAgo = new Date();
  thirtyDaysAgo.setDate(thirtyDaysAgo.getDate() - 30);

  const [totalCustomers, newCustomers, customerIds] = await Promise.all([
    User.countDocuments({ role: "user" }),

    User.countDocuments({
      role: "user",
      createdAt: { $gte: thirtyDaysAgo },
    }),

    User.distinct("_id", { role: "user" }),
  ]);

  const repeatResult = await Order.aggregate([
    {
      $match: {
        user: { $in: customerIds },
      },
    },
    {
      $group: {
        _id: "$user",
        orderCount: { $sum: 1 },
      },
    },
    {
      $match: {
        orderCount: { $gte: 2 },
      },
    },
    {
      $count: "total",
    },
  ]);

  return {
    totalCustomers,
    newCustomers,
    repeatCustomers: repeatResult[0]?.total || 0,
  };
};
