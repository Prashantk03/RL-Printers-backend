import { Request, Response } from "express";

import {
  createQuotationService,
  getAllQuotationsService,
  getQuotationByIdService,
  updateQuotationService,
  sendQuotationService,
} from "../services/quotationService";
import { generateQuotationPdf } from "../services/quotationPdfService";

// Create quotation
export const createQuotation = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const quotation = await createQuotationService(req.body);

    res.status(201).json({
      success: true,
      message: "Quotation created successfully.",
      data: quotation,
    });
  } catch (error: any) {
    res.status(400).json({
      success: false,
      message: error.message || "Failed to create quotation.",
    });
  }
};

// Fetch all quotations
export const fetchAllQuotations = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const search = String(req.query.search || "");
    const status = String(req.query.status || "All");

    const result = await getAllQuotationsService({
      page,
      limit,
      search,
      status,
    });

    res.status(200).json({
      success: true,
      data: result.quotations,
      pagination: result.pagination,
    });
  } catch (error: any) {
    res.status(500).json({
      success: false,
      message: error.message || "Failed to fetch quotations.",
    });
  }
};

// Fetch quotation by ID
export const fetchQuotationById = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const quotation = await getQuotationByIdService(String(req.params.id));

    res.status(200).json({
      success: true,
      data: quotation,
    });
  } catch (error: any) {
    const statusCode = error.message === "Quotation not found." ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to fetch quotation.",
    });
  }
};

// Update draft quotation
export const editQuotation = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const quotation = await updateQuotationService(
      String(req.params.id),
      req.body,
    );

    res.status(200).json({
      success: true,
      message: "Quotation updated successfully.",
      data: quotation,
    });
  } catch (error: any) {
    const statusCode = error.message === "Quotation not found." ? 404 : 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to update quotation.",
    });
  }
};

// Download quotation PDF
export const downloadQuotationPdf = async (
  req: Request,
  res: Response,
): Promise<void> => {
  try {
    const quotation = await getQuotationByIdService(String(req.params.id));

    const pdfBuffer = await generateQuotationPdf(quotation);

    res.setHeader("Content-Type", "application/pdf");

    res.setHeader(
      "Content-Disposition",
      `attachment; filename="${quotation.quotationNumber}.pdf"`,
    );

    res.setHeader("Content-Length", pdfBuffer.length);

    res.status(200).send(pdfBuffer);
  } catch (error: any) {
    console.error("PDF generation failed:", error);

    const statusCode = error.message === "Quotation not found." ? 404 : 500;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to generate quotation PDF.",
    });
  }
};

// Send quotation to customer
export const sendQuotation = async (
  req: Request,
  res: Response
): Promise<void> => {
  try {
    const quotation = await sendQuotationService(
      String(req.params.id)
    );

    res.status(200).json({
      success: true,
      message: "Quotation sent successfully.",
      data: quotation,
    });
  } catch (error: any) {
    console.error("Send quotation error:", error);

    const statusCode =
      error.message === "Quotation not found."
        ? 404
        : error.message === "Invalid quotation ID."
        ? 400
        : 400;

    res.status(statusCode).json({
      success: false,
      message: error.message || "Failed to send quotation.",
    });
  }
};