import "dotenv/config";

import express from "express";
import cors from "cors";
import { connectDB } from "./config/db";

import authRoutes from "./routes/authRoutes";
import orderRoutes from "./routes/orderRoutes";
import customerRoutes from "./routes/customerRoutes";
import settingsRoute from "./routes/settingsRoutes";
import emailTestRoutes from "./routes/emailTestRoutes";
import enquiryRoutes from "./routes/enquiryRoutes";
import quotationRoutes from "./routes/quotationRoutes";

import customerDashboardRoutes from "./routes/customerDashboardRoutes";
import customerQuotationRoutes from "./routes/customerQuotationRoutes";

import { protect } from "./middleware/authMiddleware";
import { errorHandler } from "./middleware/errorMiddleware";

const app = express();

const allowedOrigins = ["http://localhost:5173", process.env.CLIENT_URL].filter(
  Boolean,
);

app.use(
  cors({
    origin: (origin, callback) => {
      if (!origin || allowedOrigins.includes(origin)) {
        return callback(null, true);
      }

      return callback(new Error("Not allowed by CORS"));
    },
  }),
);

app.use(express.json());
app.use("/api/auth", authRoutes);
app.use("/api/orders", orderRoutes);
app.use("/api/customers", customerRoutes);
app.use("/api/settings", settingsRoute);
app.use("/uploads", express.static("uploads"));
app.use("/api/enquiries", enquiryRoutes);
app.use("/api/quotations", quotationRoutes);

app.use("/api/customer/dashboard", customerDashboardRoutes);
app.use("/api/customer/quotations", customerQuotationRoutes);

app.use("/api/test-email", emailTestRoutes);

app.get("/", (req, res) => {
  res.send("RL Printers API running");
});
app.get("/api/protected", protect, (req, res) => {
  res.json({ message: "You accessed a protected route" });
});

app.use(errorHandler);

const PORT = process.env.PORT || 5000;
connectDB();

app.listen(PORT, () => {
  console.log(`Server running on port ${PORT}`);
});
