import { Request, Response, NextFunction } from "express";
import {
  createEnquiry,
  getAllEnquiries,
  getEnquiryById,
  updateEnquiry,
} from "../services/enquiryService";
import { uploadEnquiryFile } from "../services/cloudinaryService";
import { IEnquiryAttachment } from "../models/Enquiries";

//*************Submit Enquiry************/
export const submitEnquiry = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const {
      customerName,
      email,
      phone,
      companyName,
      service,
      quantity,
      width,
      height,
      measurementUnit,
      material,
      description,
      selectedSize,
    } = req.body;

    if (
      !customerName?.trim() ||
      !email?.trim() ||
      !phone?.trim() ||
      !service?.trim() ||
      !description?.trim()
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide all required enquiry details.",
      });
      return;
    }

    // Validate custom dimensions when supplied
    const parsedWidth =
      width !== undefined && width !== "" ? Number(width) : undefined;
    const parsedHeight =
      height !== undefined && height !== "" ? Number(height) : undefined;

    if (
      (parsedWidth !== undefined && (!Number.isFinite(parsedWidth) || parsedWidth <= 0)) ||
      (parsedHeight !== undefined && (!Number.isFinite(parsedHeight) || parsedHeight <= 0))
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide valid width and height values.",
      });
      return;
    }

    if (
      (parsedWidth !== undefined && parsedHeight === undefined) ||
      (parsedHeight !== undefined && parsedWidth === undefined)
    ) {
      res.status(400).json({
        success: false,
        message: "Please provide both width and height.",
      });
      return;
    }

    const user = (req as any).user;

    // Upload the optional attachment to Cloudinary
    let attachmentDetails: IEnquiryAttachment[] = [];

    if (req.file) {
      const uploadedFile = await uploadEnquiryFile(req.file);
      attachmentDetails = [uploadedFile];
    }

    const enquiry = await createEnquiry({
      customerId: user?._id?.toString() || null,
      customerName: customerName.trim(),
      email: email.trim().toLowerCase(),
      phone: phone.trim(),
      companyName: companyName?.trim() || undefined,
      service: service.trim(),
      quantity: quantity ? Number(quantity) : undefined,
      width: parsedWidth,
      height: parsedHeight,
      measurementUnit: measurementUnit || "inch",
      material: material?.trim() || undefined,
      description: description.trim(),
      selectedSize: selectedSize?.trim() || undefined,
      attachments: attachmentDetails.map((file) => file.url),
      attachmentDetails,
    });

    res.status(201).json({
      success: true,
      message: "Your enquiry has been submitted successfully.",
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

//*************Fetch Enquiry************/
export const fetchAllEnquiries = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const page = Math.max(1, Number(req.query.page) || 1);
    const limit = Math.min(100, Math.max(1, Number(req.query.limit) || 10));

    const search = req.query.search as string | undefined;
    const status = req.query.status as string | undefined;

    const result = await getAllEnquiries({
      page,
      limit,
      search,
      status,
    });

    res.status(200).json({
      success: true,
      data: result.enquiries,
      pagination: result.pagination,
    });
  } catch (error) {
    next(error);
  }
};

//*************Fetch Single Enquiry************/
export const fetchEnquiryById = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const enquiryId = String(req.params.id);
    const enquiry = await getEnquiryById(enquiryId);

    res.status(200).json({
      success: true,
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};

//**********Update Enquiry*************/
export const editEnquiry = async (
  req: Request,
  res: Response,
  next: NextFunction,
) => {
  try {
    const { status, adminNotes } = req.body;

    const enquiryId = String(req.params.id);

    const enquiry = await updateEnquiry(enquiryId, {
      status,
      adminNotes,
    });

    res.status(200).json({
      success: true,
      message: "Enquiry updated successfully.",
      data: enquiry,
    });
  } catch (error) {
    next(error);
  }
};