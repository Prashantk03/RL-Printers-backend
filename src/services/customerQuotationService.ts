
import mongoose from "mongoose";
import Quotation from "../models/Quotation";
import Enquiry from "../models/Enquiries";
import Order from "../models/Order";
import { generateQuotationPdf } from "./quotationPdfService";

const visibleStatuses = ["Sent", "Accepted", "Rejected", "Expired"];

export const getMyQuotationsService = async (userId: string) => {
  return Quotation.find({
    customerId: userId,
    status: { $in: visibleStatuses },
  })
    .sort({ createdAt: -1 })
    .select("-adminNotes")
    .lean();
};

export const getMyQuotationByIdService = async (
  userId: string,
  quotationId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(quotationId)) {
    throw new Error("Invalid quotation ID.");
  }

  const quotation = await Quotation.findOne({
    _id: quotationId,
    customerId: userId,
    status: { $in: visibleStatuses },
  }).select("-adminNotes");

  if (!quotation) {
    throw new Error("Quotation not found.");
  }

  return quotation;
};

export const downloadMyQuotationPdfService = async (
  userId: string,
  quotationId: string
) => {
  const quotation = await getMyQuotationByIdService(
    userId,
    quotationId
  );

  const pdfBuffer = await generateQuotationPdf(quotation);

  return {
    pdfBuffer,
    quotationNumber: quotation.quotationNumber,
  };
};

export const acceptMyQuotationService = async (
  userId: string,
  quotationId: string
) => {
  if (!mongoose.Types.ObjectId.isValid(quotationId)) {
    throw new Error("Invalid quotation ID.");
  }

  const session = await mongoose.startSession();

  try {
    let createdOrder: any = null;

    await session.withTransaction(async () => {
      const quotation = await Quotation.findOne({
        _id: quotationId,
        customerId: userId,
        status: "Sent",
        orderId: null,
      }).session(session);

      if (!quotation) {
        throw new Error(
          "Quotation not found, already responded to, or already accepted."
        );
      }

      if (new Date(quotation.validUntil) < new Date()) {
        throw new Error("This quotation has expired.");
      }

      if (!quotation.items || quotation.items.length === 0) {
        throw new Error("This quotation has no items.");
      }

      const enquiry = await Enquiry.findById(
        quotation.enquiryId
      ).session(session);

      if (!enquiry) {
        throw new Error("The original enquiry could not be found.");
      }

      const totalQuantity = quotation.items.reduce(
        (total, item) => total + item.quantity,
        0
      );

      const order = new Order({
        user: quotation.customerId,
        quotationId: quotation._id,
        items: quotation.items.map((item) => ({
          description: item.description,
          quantity: item.quantity,
          unit: item.unit,
          unitPrice: item.unitPrice,
          amount: item.amount,
        })),
        totalAmount: quotation.grandTotal,

        // Legacy fields retained for compatibility with existing orders.
        printingType: enquiry.service,
        quantity: totalQuantity,
        width: enquiry.width,
        height: enquiry.height,
        unit: enquiry.measurementUnit,
        message: enquiry.description,
        price: quotation.grandTotal,

        status: "Pending",
      });

      await order.save({ session });

      quotation.status = "Accepted";
      quotation.respondedAt = new Date();
      quotation.orderId = order._id;

      await quotation.save({ session });

      createdOrder = order;
    });

    if (!createdOrder) {
      throw new Error("Unable to create the order.");
    }

    return createdOrder;
  } finally {
    await session.endSession();
  }
};
