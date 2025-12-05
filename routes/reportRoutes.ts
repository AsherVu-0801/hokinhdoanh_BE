import express from "express";
import { 
    getRevenueReport, 
    getMonthlyTaxController,
    getSalesReportController,
    getDashboardController
} from "../controllers/reportController";

const router = express.Router();

// Doanh thu
router.get("/revenue", (req, res) => getRevenueReport(req as any, res));

// Thuế theo tháng
router.get("/tax", (req, res) => getMonthlyTaxController(req as any, res));

// Báo cáo bán hàng
router.get("/sales", (req, res) => getSalesReportController(req as any, res));

// Dashboard tổng quan
router.get("/dashboard", (req, res) => getDashboardController(req as any, res));

export default router;
