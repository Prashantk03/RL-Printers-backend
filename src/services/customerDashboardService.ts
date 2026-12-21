
import Order from "../models/Order";
import Quotation from "../models/Quotation";

export const getCustomerDashboardService = async (userId: string) => {
  const [
    totalQuotations,
    pendingResponses,
    activeOrders,
    completedOrders,
    recentQuotations,
    recentOrders,
  ] = await Promise.all([
    // Total visible quotations
    Quotation.countDocuments({
      customerId: userId,
      status: { $in: ["Sent", "Accepted", "Rejected", "Expired"] },
    }),

    // Quotations awaiting customer response
    Quotation.countDocuments({
      customerId: userId,
      status: "Sent",
    }),

    // Active orders
    Order.countDocuments({
      user: userId,
      status: { $in: ["Pending", "Processing", "Printing"] },
    }),

    // Completed orders
    Order.countDocuments({
      user: userId,
      status: "Completed",
    }),

    // Latest quotations
    Quotation.find({
      customerId: userId,
      status: { $in: ["Sent", "Accepted", "Rejected", "Expired"] },
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select(
        "quotationNumber grandTotal status validUntil createdAt"
      )
      .lean(),

    // Latest orders
    Order.find({
      user: userId,
    })
      .sort({ createdAt: -1 })
      .limit(5)
      .select(
        "printingType width height unit quantity price status createdAt"
      )
      .lean(),
  ]);

  return {
    statistics: {
      totalQuotations,
      pendingResponses,
      activeOrders,
      completedOrders,
    },
    recentQuotations,
    recentOrders,
  };
};
