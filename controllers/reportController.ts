import { Request, Response } from "express";
// Giả định file này chứa logic tính thuế đã được cập nhật
import { calculateTax } from "../tax";
// Import các hàm DB Service thực tế (Cần đảm bảo databaseService.ts tồn tại và đã triển khai)
import {
  getUserProfile,
  calculateTotalRevenue,
  getDetailedSalesData,
  getNetRevenue,
} from "../services/databaseService";

// --- TYPES ĐẦU VÀO VÀ ĐẦU RA ---
interface SalesRecord {
  id: number;
  product: string;
  amount: number;
  date: string;
}

interface TaxResult {
  taxAmount: number;
  taxRate: number;
  note?: string;
}

interface CustomRequest extends Request {
  user: {
    id: string;
  };
  query: {
    period?: string;
  };
}

// --- HÀM TÍNH TOÁN DỮ LIỆU ĐẦU VÀO THỰC TẾ (Sử dụng databaseService) ---
// CHÚ Ý: Các hàm này giả định đã được triển khai chính xác trong databaseService.ts

/**
 * Lấy tổng doanh thu năm (từ ngày 1/1 đến hôm nay)
 */
const getAnnualRevenue = async (userId: string): Promise<number> => {
  const now = new Date();
  const startOfYear = new Date(now.getFullYear(), 0, 1);
  // Hàm này giả định đã được triển khai trong databaseService.ts
  return calculateTotalRevenue(userId, startOfYear, now);
};

/**
 * Lấy tổng doanh thu tháng hiện tại
 */
const getCurrentMonthRevenue = async (userId: string): Promise<number> => {
  const now = new Date();
  const startOfMonth = new Date(now.getFullYear(), now.getMonth(), 1);
  // Hàm này giả định đã được triển khai trong databaseService.ts
  return calculateTotalRevenue(userId, startOfMonth, now);
};

/**
 * Lấy loại hình kinh doanh (businessType)
 */
const getBusinessType = async (userId: string): Promise<string> => {
  // Hàm này giả định đã được triển khai trong databaseService.ts
  const userProfile = await getUserProfile(userId);
  return userProfile?.businessType || "Trade";
};

// --- CONTROLLERS ---

/**
 * 1. Báo cáo Doanh thu
 * Lấy dữ liệu từ database
 */
export const getRevenueReport = async (
  req: CustomRequest,
  res: Response
): Promise<void> => {
  try {
    const { id: userId } = req.user;
    const period = req.query.period || "current";

    // Tính toán - chạy song song
    const [grossRevenue, netRevenue] = await Promise.all([
      getAnnualRevenue(userId),
      getNetRevenue(userId),
    ]);

    const reportData = {
      period: period === "current" ? "Năm hiện tại" : period,
      grossRevenue,
      netRevenue,
    };

    res.json({ data: reportData });
    return;
  } catch (error) {
    console.error("Lỗi khi lấy báo cáo doanh thu:", error);
    res.status(500).json({ message: "Internal Server Error" });
    return;
  }
};
/**
 * 2. Tính Thuế Theo Tháng (getMonthlyTaxController)
 * Tối ưu hóa: Truy vấn dữ liệu đầu vào (Doanh thu năm, Doanh thu tháng, Loại hình) song song.
 */
export const getMonthlyTaxController = async (
  req: CustomRequest,
  res: Response
): Promise<void> => {
  try {
    const { id: userId } = req.user;

    if (!userId) {
      res
        .status(401)
        .json({ message: "Yêu cầu đăng nhập để truy cập báo cáo thuế." });
      return;
    } // BƯỚC TỐI ƯU: Truy vấn song song dữ liệu đầu vào cần thiết

    const [annualRevenue, currentMonthRevenue, businessType] =
      await Promise.all([
        getAnnualRevenue(userId),
        getCurrentMonthRevenue(userId),
        getBusinessType(userId),
      ]); // 1. Tính thuế sử dụng logic mới

    const taxDetails = calculateTax(
      currentMonthRevenue,
      businessType,
      annualRevenue
    ) as TaxResult;

    res.json({
      month: new Date().getMonth() + 1,
      annualRevenueCheck: annualRevenue,
      monthRevenue: currentMonthRevenue,
      businessType,
      taxDetails: taxDetails,
    });
    return;
  } catch (error) {
    console.error("Lỗi khi tính thuế hàng tháng:", error);
    res.status(500).json({ message: "Internal Server Error" });
    return;
  }
};

/**
 * 3. Báo cáo Bán hàng chi tiết
 */
export const getSalesReportController = async (
  req: CustomRequest,
  res: Response
): Promise<void> => {
  try {
    const { id: userId } = req.user; // Sử dụng hàm DB thực tế
    const salesData = await getDetailedSalesData(userId);
    res.json({
      totalRecords: salesData.length,
      details: salesData,
    });
    return;
  } catch (error) {
    console.error("Lỗi khi lấy báo cáo bán hàng:", error);
    res.status(500).json({ message: "Internal Server Error" });
    return;
  }
};

/**
 * 4. Dashboard tổng quan (Tối ưu hóa bằng Promise.all)
 */
export const getDashboardController = async (
  req: CustomRequest,
  res: Response
): Promise<void> => {
  try {
    const { id: userId } = req.user; // TỐI ƯU HÓA QUAN TRỌNG: Lấy tất cả dữ liệu dashboard song song

    const [annualRevenue, currentMonthRevenue, businessType, netRevenue] =
      await Promise.all([
        getAnnualRevenue(userId),
        getCurrentMonthRevenue(userId),
        getBusinessType(userId),
        getNetRevenue(userId),
      ]); // Tính toán nhanh

    const taxDetails = calculateTax(
      currentMonthRevenue,
      businessType,
      annualRevenue
    ) as TaxResult;

    res.json({
      summary: {
        annualRevenue,
        netRevenue,
        currentMonthRevenue,
        taxThisMonth: taxDetails.taxAmount,
        taxRate: taxDetails.taxRate * 100, // Hiển thị %
      },
      notes: "Dữ liệu được lấy và tính toán song song thành công.",
    });
    return;
  } catch (error) {
    console.error("Lỗi khi lấy dữ liệu Dashboard:", error);
    res.status(500).json({ message: "Internal Server Error" });
    return;
  }
};

// (Named exports are declared inline above; no re-export block needed.)
