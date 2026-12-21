import Enquiries, { IEnquiry, IEnquiryAttachment } from "../models/Enquiries";
import { sendEmail } from "./emailService";

const getDownloadUrl = (url: string) => {
  return url.replace("/upload/", "/upload/fl_attachment/");
};

// Escape dynamic content before inserting it into HTML emails.
const escapeHtml = (value: string): string => {
  return value.replace(/[&<>"']/g, (char) => {
    const entities: Record<string, string> = {
      "&": "&amp;",
      "<": "&lt;",
      ">": "&gt;",
      '"': "&quot;",
      "'": "&#39;",
    };

    return entities[char];
  });
};

//************Create Enquiry***********/
interface CreateEnquiryData {
  customerId?: string | null;
  customerName: string;
  email: string;
  phone: string;
  companyName?: string;
  service: string;
  quantity?: number;
  selectedSize?: string;
  width?: number;
  height?: number;
  measurementUnit?: "inch" | "cm" | "ft" | "m";
  material?: string;
  description: string;
  attachments?: string[];
  attachmentDetails?: IEnquiryAttachment[];
}

export const createEnquiry = async (
  data: CreateEnquiryData,
): Promise<IEnquiry> => {
  // Save enquiry first so an email failure doesn't lose the request.
  const enquiry = await Enquiries.create({
    ...data,
    customerId: data.customerId || null,
    attachments: data.attachments || [],
    attachmentDetails: data.attachmentDetails || [],
  });

  const dimensions =
    enquiry.width && enquiry.height
      ? `${enquiry.width} × ${enquiry.height} ${enquiry.measurementUnit || "inch"}`
      : "Not specified";

  const uploadedFiles = enquiry.attachmentDetails || [];

  const attachmentHtml = uploadedFiles.length
    ? uploadedFiles
        .map((file) => {
          const downloadUrl = getDownloadUrl(file.url);

          return `
          <div style="margin-bottom: 15px;">
            <p>
              <strong>${escapeHtml(file.originalName)}</strong>
            </p>

            <a
              href="${escapeHtml(downloadUrl)}"
              target="_blank"
              rel="noopener noreferrer"
              style="
                display: inline-block;
                background: #37317F;
                color: #ffffff;
                padding: 10px 18px;
                text-decoration: none;
                border-radius: 6px;
              "
            >
              Download File
            </a>
          </div>
        `;
        })
        .join("")
    : "<p>No file attached.</p>";

  const attachmentText = uploadedFiles.length
    ? uploadedFiles
        .map((file) => `${file.originalName}: ${getDownloadUrl(file.url)}`)
        .join("\n")
    : "No file attached.";

  // Notify the admin.
  const adminEmail = process.env.ADMIN_NOTIFICATION_EMAIL;

  if (adminEmail) {
    try {
      await sendEmail({
        to: adminEmail,
        subject: `New Printing Enquiry - ${enquiry.service}`,
        htmlContent: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #37317F;">New RL Printers Enquiry</h2>

            <p><strong>Enquiry ID:</strong> ${enquiry._id}</p>
            <p><strong>Customer:</strong> ${enquiry.customerName}</p>
            <p><strong>Email:</strong> ${enquiry.email}</p>
            <p><strong>Phone:</strong> ${enquiry.phone}</p>
            <p><strong>Service:</strong> ${enquiry.service}</p>
            <p><strong>Quantity:</strong> ${enquiry.quantity || "Not specified"}</p>
            <p><strong>Selected Size:</strong> ${enquiry.selectedSize || "Not specified"}</p>
            <p><strong>Dimensions:</strong> ${dimensions}</p>
            <p><strong>Material:</strong> ${enquiry.material || "Not specified"}</p>

            <p><strong>Description:</strong></p>
            <p>${enquiry.description}</p>

            <h3 style="color: #37317F;">Uploaded Files</h3>
            ${attachmentHtml}
          </div>
        `,
        textContent: `
New RL Printers Enquiry
Enquiry ID: ${enquiry._id}
Customer: ${enquiry.customerName}
Email: ${enquiry.email}
Phone: ${enquiry.phone}
Service: ${enquiry.service}
Quantity: ${enquiry.quantity || "Not specified"}
Selected Size: ${enquiry.selectedSize || "Not specified"}
Dimensions: ${dimensions}
Material: ${enquiry.material || "Not specified"}
Description: ${enquiry.description}

Uploaded Files:
${attachmentText}
        `,
      });
    } catch (error) {
      console.error("Admin enquiry notification failed:", error);
    }
  }

  // Acknowledge the customer's enquiry.
  try {
    await sendEmail({
      to: enquiry.email,
      subject: "We received your enquiry - RL Printers",
      htmlContent: `
        <div style="font-family: Arial, sans-serif; padding: 20px;">
          <h2 style="color: #37317F;">Thank you, ${enquiry.customerName}!</h2>
          <p>We have received your printing enquiry.</p>
          <p>Our team will review your requirements and get back to you.</p>
          <p><strong>Service:</strong> ${enquiry.service}</p>
          <p><strong>Enquiry Reference:</strong> ${enquiry._id}</p>
          <p>Thank you for choosing RL Printers.</p>
        </div>
      `,
      textContent: `Hello ${enquiry.customerName}, we have received your ${enquiry.service} enquiry. Reference: ${enquiry._id}.`,
    });
  } catch (error) {
    console.error("Customer acknowledgement email failed:", error);
  }

  return enquiry;
};

//***************Get Enquiry*****************/
interface GetEnquiriesOptions {
  page: number;
  limit: number;
  search?: string;
  status?: string;
}

export const getAllEnquiries = async ({
  page,
  limit,
  search,
  status,
}: GetEnquiriesOptions) => {
  const filter: Record<string, any> = {};

  if (search?.trim()) {
    const searchRegex = new RegExp(search.trim(), "i");

    filter.$or = [
      { customerName: searchRegex },
      { email: searchRegex },
      { phone: searchRegex },
      { companyName: searchRegex },
      { service: searchRegex },
    ];
  }

  if (status && status !== "All") {
    filter.status = status;
  }

  const skip = (page - 1) * limit;

  const [enquiries, total] = await Promise.all([
    Enquiries.find(filter)
      .sort({ createdAt: -1 })
      .skip(skip)
      .limit(limit)
      .populate("customerId", "name email")
      .lean(),

    Enquiries.countDocuments(filter),
  ]);

  return {
    enquiries,
    pagination: {
      total,
      page,
      limit,
      totalPages: Math.ceil(total / limit),
    },
  };
};

//**********Get Single Enquiry*********/
export const getEnquiryById = async (id: string) => {
  const enquiry = await Enquiries.findById(id)
    .populate("customerId", "name email")
    .lean();

  if (!enquiry) {
    throw new Error("Enquiry not found.");
  }

  return enquiry;
};

//**********Update Enquiry*************/
export const updateEnquiry = async (
  id: string,
  data: {
    status?: "New" | "In Progress" | "Quoted" | "Converted" | "Closed";
    adminNotes?: string;
  },
) => {
  const enquiry = await Enquiries.findByIdAndUpdate(
    id,
    { $set: data },
    { returnDocument: "after", runValidators: true },
  )
    .populate("customerId", "name email")
    .lean();

  if (!enquiry) {
    throw new Error("Enquiry not found.");
  }

  return enquiry;
};
