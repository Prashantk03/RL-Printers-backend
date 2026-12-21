
import { Request, Response } from "express";

import {
  getMyQuotationsService,
  getMyQuotationByIdService,
  downloadMyQuotationPdfService,
  acceptMyQuotationService,
} from "../services/customerQuotationService";

// Get logged-in customer's quotations
export const getMyQuotations = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = String((req as any).user._id);

    const quotations = await getMyQuotationsService(userId);

    res.status(200).json({
      success: true,
      data: quotations,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch quotations.",
    });
  }
};

// Get a single customer quotation
export const getMyQuotationById = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = String((req as any).user._id);

    const quotation = await getMyQuotationByIdService(
      userId,
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      data: quotation,
    });
  } catch (error: any) {
    const statusCode =
      error.message === "Quotation not found." ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to fetch quotation.",
    });
  }
};

// Download customer's quotation PDF
export const downloadMyQuotationPdf = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = String((req as any).user._id);

    const { pdfBuffer, quotationNumber } =
      await downloadMyQuotationPdfService(
        userId,
        String(req.params.id)
      );

    res.setHeader("Content-Type", "application/pdf");
    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${quotationNumber}.pdf"`
    );
    res.setHeader("Content-Length", pdfBuffer.length);

    res.status(200).send(pdfBuffer);
  } catch (error: any) {
    const statusCode =
      error.message === "Quotation not found." ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to download quotation.",
    });
  }
};

// Accept customer's quotation and create an order
export const acceptMyQuotation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const userId = String((req as any).user._id);

    const order = await acceptMyQuotationService(
      userId,
      String(req.params.id)
    );

    res.status(201).json({
      success: true,
      message: "Quotation accepted and order created successfully.",
      data: order,
    });
  } catch (error: any) {
    const message = error.message || "Failed to accept quotation.";

    const statusCode =
      message === "Invalid quotation ID." ? 400 :
      message === "Quotation not found, already responded to, or already accepted." ? 404 :
      message === "This quotation has expired." ? 400 :
      message === "The original enquiry could not be found." ? 404 :
      message === "This quotation has no items." ? 400 :
      500;

    res.status(statusCode).json({
      success: false,
      message,
    });
  }
};
