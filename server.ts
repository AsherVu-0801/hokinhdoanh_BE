import express from "express";
import cors from "cors";
import dotenv from "dotenv";

import productRoutes from "./routes/productRoutes";
import transactionRoutes from "./routes/transactionRoutes";
import reportRoutes from "./routes/reportRoutes";
import authRoutes from "./routes/authRoutes";

import { calculateTax } from "./tax";
import { authMiddleware } from "./middleware/auth";

// ==================== INIT APP ====================
const app = express();
app.use(cors());
app.use(express.json());

// ==================== CONFIG ====================
dotenv.config();

process.on("uncaughtException", (err) => {
  console.error("UNCAUGHT ERROR:", err);
});

process.on("unhandledRejection", (err) => {
  console.error("UNHANDLED PROMISE:", err);
});

// ==================== AUTH ROUTES ====================
app.use("/auth", authRoutes);

// ==================== BUSINESS ROUTES (Yêu cầu xác thực) ====================
app.use("/products", authMiddleware, productRoutes);
app.use("/transactions", authMiddleware, transactionRoutes);
app.use("/reports", authMiddleware, reportRoutes);

// ==================== TAX CALCULATION ROUTE ====================
app.post("/calculate-tax", (req, res) => {
  // Nhận 3 tham số từ body
  const { revenue, businessType, annualRevenue } = req.body;

  if (
    typeof revenue !== "number" ||
    typeof businessType !== "string" ||
    typeof annualRevenue !== "number"
  ) {
    return res
      .status(400)
      .json({
        message:
          "Thiếu tham số bắt buộc: revenue (số), businessType (chuỗi), annualRevenue (số)",
      });
  }

  try {
    const taxResult = calculateTax(revenue, businessType, annualRevenue);
    return res.json(taxResult);
  } catch (error) {
    console.error("Lỗi khi tính thuế qua API:", error);
    return res.status(500).json({ message: "Lỗi nội bộ khi tính thuế." });
  }
});

// ==================== ROOT ====================
app.get("/", (_, res) => {
  res.send("Backend HKD đang chạy!");
});

// ==================== RUN SERVER ====================
const PORT = process.env.PORT || 4000;
app.listen(PORT, () => console.log("Server chạy tại http://localhost:" + PORT));
