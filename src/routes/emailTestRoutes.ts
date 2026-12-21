
import { Router, Request, Response, NextFunction } from "express";
import { protect } from "../middleware/authMiddleware";
import { adminOnly } from "../middleware/adminMiddleware";
import { sendEmail } from "../services/emailService";

const router = Router();

router.post(
  "/",
  protect,
  adminOnly,
  async (req: Request, res: Response, next: NextFunction) => {
    try {
      const recipient = process.env.ADMIN_NOTIFICATION_EMAIL;

      if (!recipient) {
        res.status(500).json({
          success: false,
          message: "Admin notification email is not configured.",
        });
        return;
      }

      await sendEmail({
        to: recipient,
        subject: "RL Printers - Email Integration Test",
        htmlContent: `
          <div style="font-family: Arial, sans-serif; padding: 20px;">
            <h2 style="color: #37317F;">RL Printers</h2>
            <p>Your Brevo email integration is working successfully!</p>
            <p>This is a test email sent from your Node.js backend.</p>
          </div>
        `,
        textContent:
          "Your Brevo email integration is working successfully!",
      });

      res.status(200).json({
        success: true,
        message: "Test email sent successfully.",
      });
    } catch (error) {
      next(error);
    }
  }
);

export default router;
