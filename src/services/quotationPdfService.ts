
import PDFDocument from "pdfkit";
import Quotation, { IQuotation } from "../models/Quotation";
import Settings from "../models/Settings";

const formatCurrency = (amount: number) =>
    `Rs. ${amount.toLocaleString("en-IN", {
        minimumFractionDigits: 2,
        maximumFractionDigits: 2,
    })}`;

const formatDate = (date: Date | string) =>
    new Date(date).toLocaleDateString("en-IN", {
        day: "2-digit",
        month: "short",
        year: "numeric",
    });

export const generateQuotationPdf = async (
    quotation: IQuotation
): Promise<Buffer> => {
    const settings = await Settings.findOne({ key: "global" });

    const business = settings?.business;

    return new Promise((resolve, reject) => {
        try {
            const doc = new PDFDocument({
                size: "A4",
                margin: 45,
                bufferPages: true,
                info: {
                    Title: `Quotation ${quotation.quotationNumber}`,
                    Author: business?.name || "RL Printers",
                },
            });

            const chunks: Buffer[] = [];

            doc.on("data", (chunk: Buffer) => {
                chunks.push(Buffer.from(chunk));
            });

            doc.on("end", () => {
                resolve(Buffer.concat(chunks));
            });

            doc.on("error", reject);

            const pageWidth = doc.page.width;
            const left = 45;
            const right = pageWidth - 45;
            const contentWidth = right - left;

            // Business Header
            doc
                .fillColor("#37317F")
                .font("Helvetica-Bold")
                .fontSize(24)
                .text(business?.name || "RL Printers", left, 45);

            doc
                .fillColor("#F36B21")
                .font("Helvetica-Bold")
                .fontSize(11)
                .text("QUOTATION", left, 82);

            // Business Contact Details
            let businessY = 45;

            doc
                .fillColor("#555555")
                .font("Helvetica")
                .fontSize(9);

            if (business?.address) {
                doc.text(business.address, 330, businessY, {
                    width: 220,
                    align: "right",
                });
                businessY += doc.heightOfString(business.address, {
                    width: 220,
                    align: "right",
                }) + 4;
            }

            if (business?.phone) {
                doc.text(`Phone: ${business.phone}`, 330, businessY, {
                    width: 220,
                    align: "right",
                });
                businessY += 14;
            }

            if (business?.email) {
                doc.text(`Email: ${business.email}`, 330, businessY, {
                    width: 220,
                    align: "right",
                });
                businessY += 14;
            }

            if (business?.website) {
                doc.text(business.website, 330, businessY, {
                    width: 220,
                    align: "right",
                });
            }

            doc
                .moveTo(left, 125)
                .lineTo(right, 125)
                .strokeColor("#dddddd")
                .stroke();

            // Quotation Information
            let y = 145;

            doc
                .fillColor("#222222")
                .font("Helvetica-Bold")
                .fontSize(10)
                .text("Quotation Details", left, y);

            y += 22;

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#555555");

            doc.text(`Quotation No: ${quotation.quotationNumber}`, left, y);
            doc.text(`Date: ${formatDate(quotation.createdAt)}`, 320, y);

            y += 18;

            doc.text(`Valid Until: ${formatDate(quotation.validUntil)}`, left, y);

            // Customer Information
            y += 35;

            doc
                .font("Helvetica-Bold")
                .fontSize(11)
                .fillColor("#37317F")
                .text("Bill To", left, y);

            y += 20;

            doc
                .font("Helvetica-Bold")
                .fontSize(10)
                .fillColor("#222222")
                .text(quotation.customerDetails.name, left, y);

            y += 16;

            doc
                .font("Helvetica")
                .fontSize(9)
                .fillColor("#555555")
                .text(quotation.customerDetails.email, left, y);

            y += 14;

            doc.text(`Phone: ${quotation.customerDetails.phone}`, left, y);

            if (quotation.customerDetails.companyName) {
                y += 14;
                doc.text(
                    `Company: ${quotation.customerDetails.companyName}`,
                    left,
                    y
                );
            }

            // Items Table
            y += 35;

            const columns = {
                description: left + 10,
                quantity: 310,
                unit: 365,
                price: 425,
                amount: 490,
            };

            const headerHeight = 30;

            doc
                .rect(left, y, contentWidth, headerHeight)
                .fill("#37317F");

            doc
                .fillColor("#ffffff")
                .font("Helvetica-Bold")
                .fontSize(8);

            doc.text("Description", columns.description, y + 10, {
                width: 180,
            });
            doc.text("Qty", columns.quantity, y + 10, { width: 40 });
            doc.text("Unit", columns.unit, y + 10, { width: 45 });
            doc.text("Price", columns.price, y + 10, { width: 55 });
            doc.text("Amount", columns.amount, y + 10, { width: 65 });

            y += headerHeight;

            // Item Rows
            quotation.items.forEach((item, index) => {
                const descriptionHeight = doc.heightOfString(
                    item.description,
                    { width: 190 }
                );

                const rowHeight = Math.max(32, descriptionHeight + 16);

                // Start a new page when required
                if (y + rowHeight > 700) {
                    doc.addPage();
                    y = 50;
                }

                if (index % 2 === 0) {
                    doc
                        .rect(left, y, contentWidth, rowHeight)
                        .fill("#f7f7fa");
                }

                doc
                    .fillColor("#333333")
                    .font("Helvetica")
                    .fontSize(8);

                doc.text(item.description, columns.description, y + 8, {
                    width: 190,
                });

                doc.text(String(item.quantity), columns.quantity, y + 8, {
                    width: 40,
                });

                doc.text(item.unit, columns.unit, y + 8, {
                    width: 50,
                });

                doc.text(
                    formatCurrency(item.unitPrice),
                    columns.price,
                    y + 8,
                    { width: 60 }
                );

                doc.text(
                    formatCurrency(item.amount),
                    columns.amount,
                    y + 8,
                    { width: 70 }
                );

                y += rowHeight;
            });

            // Pricing Summary
            y += 25;

            const summaryX = 340;
            const valueX = 455;
            const summaryWidth = 100;

            const addSummaryRow = (
                label: string,
                value: number,
                bold = false
            ) => {
                doc
                    .font(bold ? "Helvetica-Bold" : "Helvetica")
                    .fontSize(bold ? 11 : 9)
                    .fillColor("#333333");

                doc.text(label, summaryX, y, {
                    width: summaryWidth,
                });

                doc.text(formatCurrency(value), valueX, y, {
                    width: 100,
                    align: "right",
                });

                y += bold ? 23 : 18;
            };

            addSummaryRow("Subtotal", quotation.subtotal);
            addSummaryRow("Discount", -quotation.discount);
            addSummaryRow("Taxable Amount", quotation.taxableAmount);
            addSummaryRow(
                `GST (${quotation.gstRate}%)`,
                quotation.gstAmount
            );

            doc
                .moveTo(summaryX, y)
                .lineTo(right, y)
                .strokeColor("#dddddd")
                .stroke();

            y += 12;

            addSummaryRow("Grand Total", quotation.grandTotal, true);

            // Terms and Conditions
            if (quotation.termsAndConditions) {
                y += 20;

                if (y > 700) {
                    doc.addPage();
                    y = 50;
                }

                doc
                    .font("Helvetica-Bold")
                    .fontSize(10)
                    .fillColor("#37317F")
                    .text("Terms & Conditions", left, y);

                y += 18;

                doc
                    .font("Helvetica")
                    .fontSize(9)
                    .fillColor("#555555")
                    .text(quotation.termsAndConditions, left, y, {
                        width: contentWidth,
                        lineGap: 3,
                    });
            }

            // Footer
            doc
                .font("Helvetica")
                .fontSize(8)
                .fillColor("#888888")
                .text(
                    "Thank you for considering RL Printers.",
                    left,
                    775,
                    {
                        width: contentWidth,
                        align: "center",
                    }
                );

            doc.end();
        } catch (error) {
            reject(error);
        }
    });
};
