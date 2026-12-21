
import { UploadApiResponse } from "cloudinary";
import cloudinary from "../config/cloudinary";
import { Readable } from "stream";

interface UploadResult {
  url: string;
  publicId: string;
  originalName: string;
  format: string;
  resourceType: string;
}

export const uploadEnquiryFile = async (
  file: Express.Multer.File,
): Promise<UploadResult> => {
  return new Promise((resolve, reject) => {
    // Upload PDFs and images using Cloudinary's image resource type.
    const resourceType = "image";

    const fileName = file.originalname.replace(/\.[^/.]+$/, "");

    const stream = cloudinary.uploader.upload_stream(
      {
        folder: "rl-printers/enquiries",
        resource_type: resourceType,
        public_id: `${Date.now()}-${fileName.replace(/\s+/g, "_")}`,
        use_filename: false,
        unique_filename: true,
      },
      (error, result?: UploadApiResponse) => {
        if (error || !result) {
          return reject(error || new Error("Cloudinary upload failed."));
        }

        resolve({
          url: result.secure_url,
          publicId: result.public_id,
          originalName: file.originalname,
          format:
            result.format ||
            file.originalname.split(".").pop()?.toLowerCase() ||
            "unknown",
          resourceType: result.resource_type,
        });
      },
    );

    Readable.from(file.buffer).pipe(stream);
  });
};
