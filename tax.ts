/**
 * TÍNH TOÁN THUẾ THEO CHÍNH SÁCH MỚI (TỪ 01/2026)
 * - Chuyển sang tính Thuế Doanh Thu thay vì VAT + TNCN riêng.
 * - Áp dụng ngưỡng miễn thuế 200 triệu/năm.
 * - Áp dụng tỷ lệ thuế suất theo ngành nghề (1% - 5%).
 * * @param revenue - Doanh thu (Doanh thu tháng hoặc kỳ báo cáo)
 * @param businessType - Loại hình kinh doanh ('Trade', 'Service',...)
 * @param annualRevenue - Tổng doanh thu năm (Để kiểm tra ngưỡng 200 triệu VNĐ)
 */

// Định nghĩa Tỷ lệ Thuế Doanh Thu (Tỷ lệ Thuế khoán mới)
// Cần tham chiếu chính xác theo thông tư mới nhất.
export interface TaxResult {
    taxRate: number;
    taxAmount: number;
    note?: string;
}

export const TAX_RATES: Record<string, number> = {
    'Trade': 0.01,   // Thương mại: 1%
    'Service': 0.05, // Dịch vụ: 5%
    'Production': 0.03, // Sản xuất: 3%
    // Bổ sung các loại hình khác
};

export const REVENUE_THRESHOLD = 200_000_000; // Ngưỡng miễn thuế 200 triệu VNĐ/năm

export function calculateTax(revenue: number, businessType: string, annualRevenue: number): TaxResult {
    // 1. Kiểm tra ngưỡng miễn thuế (dựa trên Doanh thu năm)
    if (annualRevenue <= REVENUE_THRESHOLD) {
        return {
            taxRate: 0,
            taxAmount: 0,
            note: "Miễn thuế do Doanh thu năm <= 200 triệu VNĐ"
        };
    }

    // 2. Lấy tỷ lệ thuế suất theo loại hình kinh doanh
    const taxRate = TAX_RATES[businessType] || 0; // Mặc định 0 nếu không tìm thấy

    // 3. Tính thuế doanh thu (Thuế khoán mới = Doanh thu * Tỷ lệ thuế suất)
    // Lưu ý: Thuế tính trên toàn bộ doanh thu (revenue)
    const taxAmount = revenue * taxRate; 
    
    return {
        taxRate,
        taxAmount,
        note: `Thuế suất áp dụng: ${taxRate * 100}%`
    } as TaxResult;
}