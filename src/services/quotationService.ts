
import mongoose from "mongoose";
import Quotation, {
  IQuotationItem,
  QuotationStatus,
} from "../models/Quotation";
import Enquiries from "../models/Enquiries";
import Counter from "../models/Counter";
import { sendEmail } from "./emailService";
import { generateQuotationPdf } from "./quotationPdfService";

// Round monetary values to 2 decimal places
const roundAmount = (value: number): number => {
  return Math.round((value + Number.EPSILON) * 100) / 100;
};

// Generate quotation number: RLQ-2026-0001
const generateQuotationNumber = async (): Promise<string> => {
  const year = new Date().getFullYear();
  const counterId = `quotation-${year}`;

  const counter = await Counter.findByIdAndUpdate(
    counterId,
    { $inc: { sequence: 1 } },
    {
      upsert: true,
      returnDocument: "after",
      setDefaultsOnInsert: true,
    }
  );

  if (!counter) {
    throw new Error("Unable to generate quotation number.");
  }

  return `RLQ-${year}-${String(counter.sequence).padStart(4, "0")}`;
};

// Calculate all quotation amounts on the backend
const calculateQuotationTotals = (
  items: IQuotationItem[],
  discount: number,
  gstRate: number
) => {
  const subtotal = roundAmount(
    items.reduce((total, item) => total + item.amount, 0)
  );

  if (discount < 0 || discount > subtotal) {
    throw new Error("Discount cannot exceed the subtotal.");
  }

  if (gstRate < 0 || gstRate > 100) {
    throw new Error("GST rate must be between 0 and 100.");
  }

  const taxableAmount = roundAmount(subtotal - discount);
  const gstAmount = roundAmount((taxableAmount * gstRate) / 100);
  const grandTotal = roundAmount(taxableAmount + gstAmount);

  return {
    subtotal,
    discount,
    taxableAmount,
    gstRate,
    gstAmount,
    grandTotal,
  };
};

// Prepare and validate quotation items
const prepareQuotationItems = (items: any[]): IQuotationItem[] => {
  if (!Array.isArray(items) || items.length === 0) {
    throw new Error("At least one quotation item is required.");
  }

  return items.map((item) => {
    const description = String(item.description || "").trim();
    const quantity = Number(item.quantity);
    const unitPrice = Number(item.unitPrice);
    const unit = String(item.unit || "piece").trim();

    if (!description) {
      throw new Error("Item description is required.");
    }

    if (!Number.isFinite(quantity) || quantity <= 0) {
      throw new Error("Item quantity must be greater than zero.");
    }

    if (!Number.isFinite(unitPrice) || unitPrice < 0) {
      throw new Error("Item unit price cannot be negative.");
    }

    return {
      description,
      quantity,
      unit,
      unitPrice: roundAmount(unitPrice),
      amount: roundAmount(quantity * unitPrice),
    };
  });
};

// Create quotation from an enquiry
export const createQuotationService = async (data: any) => {
  const {
    enquiryId,
    items,
    discount = 0,
    gstRate,
    validUntil,
    termsAndConditions,
    adminNotes,
  } = data;

  if (!mongoose.Types.ObjectId.isValid(enquiryId)) {
    throw new Error("Invalid enquiry ID.");
  }

  const enquiry = await Enquiries.findById(enquiryId);

  if (!enquiry) {
    throw new Error("Enquiry not found.");
  }

  if (!validUntil || new Date(validUntil).toString() === "Invalid Date") {
    throw new Error("A valid quotation expiry date is required.");
  }

  if (new Date(validUntil).getTime() < Date.now()) {
    throw new Error("Quotation expiry date cannot be in the past.");
  }

  const preparedItems = prepareQuotationItems(items);
  const parsedDiscount = Number(discount);
  const parsedGstRate = Number(gstRate);

  if (!Number.isFinite(parsedDiscount)) {
    throw new Error("Invalid discount amount.");
  }

  if (!Number.isFinite(parsedGstRate)) {
    throw new Error("Invalid GST rate.");
  }

  const totals = calculateQuotationTotals(
    preparedItems,
    parsedDiscount,
    parsedGstRate
  );

  const quotationNumber = await generateQuotationNumber();

  const quotation = await Quotation.create({
    quotationNumber,
    enquiryId: enquiry._id,
    customerId: enquiry.customerId,
    customerDetails: {
      name: enquiry.customerName,
      email: enquiry.email,
      phone: enquiry.phone,
      companyName: enquiry.companyName,
    },
    items: preparedItems,
    ...totals,
    validUntil: new Date(validUntil),
    status: "Draft",
    termsAndConditions,
    adminNotes,
  });

  return quotation;
};

// Get all quotations with pagination, search and status filter
export const getAllQuotationsService = async ({
  page = 1,
  limit = 10,
  search = "",
  status = "All",
}: {
  page?: number;
  limit?: number;
  search?: string;
  status?: string;
}) => {
  const skip = (page - 1) * limit;

  const filter: any = {};

  if (status && status !== "All") {
    filter.status = status;
  }

  if (search.trim()) {
    const safeSearch = search.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    const regex = new RegExp(safeSearch, "i");

    filter.$or = [
      { quotationNumber: regex },
      { "customerDetails.name": regex },
      { "customerDetails.email": regex },
      { "customerDetails.phone": regex },
    ];
  }

  const [quotations, total] = await Promise.all([
    Quotation.find(filter)
      .populate("enquiryId", "service")
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .lean(),

    Quotation.countDocuments(filter),
  ]);

  return {
    quotations,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

// Get a single quotation
export const getQuotationByIdService = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid quotation ID.");
  }

  const quotation = await Quotation.findById(id)
    .populate("enquiryId")
    .populate("customerId", "name email")
    .lean();

  if (!quotation) {
    throw new Error("Quotation not found.");
  }

  return quotation;
};

// Update a draft quotation
export const updateQuotationService = async (
  id: string,
  data: any
) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid quotation ID.");
  }

  const quotation = await Quotation.findById(id);

  if (!quotation) {
    throw new Error("Quotation not found.");
  }

  if (quotation.status !== "Draft") {
    throw new Error("Only draft quotations can be edited.");
  }

  if (data.items !== undefined) {
    quotation.items = prepareQuotationItems(data.items) as any;
  }

  if (data.discount !== undefined) {
    quotation.discount = Number(data.discount);
  }

  if (data.gstRate !== undefined) {
    quotation.gstRate = Number(data.gstRate);
  }

  if (
    data.items !== undefined ||
    data.discount !== undefined ||
    data.gstRate !== undefined
  ) {
    const totals = calculateQuotationTotals(
      quotation.items,
      quotation.discount,
      quotation.gstRate
    );

    quotation.subtotal = totals.subtotal;
    quotation.discount = totals.discount;
    quotation.taxableAmount = totals.taxableAmount;
    quotation.gstRate = totals.gstRate;
    quotation.gstAmount = totals.gstAmount;
    quotation.grandTotal = totals.grandTotal;
  }

  if (data.validUntil !== undefined) {
    const date = new Date(data.validUntil);

    if (Number.isNaN(date.getTime()) || date.getTime() < Date.now()) {
      throw new Error("Please provide a valid future expiry date.");
    }

    quotation.validUntil = date;
  }

  if (data.termsAndConditions !== undefined) {
    quotation.termsAndConditions = data.termsAndConditions;
  }

  if (data.adminNotes !== undefined) {
    quotation.adminNotes = data.adminNotes;
  }

  await quotation.save();

  return quotation;
};

// Send Quotation Service
export const sendQuotationService = async (id: string) => {
  if (!mongoose.Types.ObjectId.isValid(id)) {
    throw new Error("Invalid quotation ID.");
  }

  const quotation = await Quotation.findById(id);

  if (!quotation) {
    throw new Error("Quotation not found.");
  }

  if (quotation.status !== "Draft") {
    throw new Error("Only draft quotations can be sent.");
  }

  if (new Date(quotation.validUntil).getTime() < Date.now()) {
    throw new Error("This quotation has expired.");
  }

  if (!quotation.customerDetails.email) {
    throw new Error("Customer email address is missing.");
  }

  // Generate quotation PDF
  const pdfBuffer = await generateQuotationPdf(quotation);

  // Prepare email attachment
  const pdfAttachment = {
    name: `${quotation.quotationNumber}.pdf`,
    content: pdfBuffer.toString("base64"),
  };

  // Send quotation email through Brevo
  await sendEmail({
    to: quotation.customerDetails.email,
    subject: `Quotation ${quotation.quotationNumber} - RL Printers`,
    htmlContent: `
      <div style="font-family: Arial, sans-serif; color: #333; line-height: 1.6;">
        <h2 style="color: #37317F;">RL Printers</h2>

        <p>Dear ${quotation.customerDetails.name},</p>

        <p>
          Thank you for your enquiry. Please find your quotation
          <strong>${quotation.quotationNumber}</strong> attached as a PDF.
        </p>

        <p>
          <strong>Quotation Amount:</strong>
          Rs. ${quotation.grandTotal.toLocaleString("en-IN", {
            minimumFractionDigits: 2,
            maximumFractionDigits: 2,
          })}
        </p>

        <p>
          <strong>Valid Until:</strong>
          ${new Date(quotation.validUntil).toLocaleDateString("en-IN")}
        </p>

        <p>Please review the attached quotation.</p>

        <p>
          If you have any questions, please reply to this email.
        </p>

        <p>
          Regards,<br />
          <strong>RL Printers</strong>
        </p>
      </div>
    `,
    textContent: `
Dear ${quotation.customerDetails.name},

Thank you for your enquiry.

Please find quotation ${quotation.quotationNumber} attached.

Quotation Amount: Rs. ${quotation.grandTotal}
Valid Until: ${new Date(quotation.validUntil).toLocaleDateString("en-IN")}

Regards,
RL Printers
    `,
    attachments: [pdfAttachment],
  });

  // Update quotation only after Brevo accepts the email
  quotation.status = "Sent";
  quotation.sentAt = new Date();

  await quotation.save();

  // Update linked enquiry
  await Enquiries.findByIdAndUpdate(quotation.enquiryId, {
    $set: { status: "Quoted" },
  });

  return quotation;
};

