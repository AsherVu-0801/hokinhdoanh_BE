import { getConnection } from 'typeorm'; 

// --- CÁC HÀM TRUY VẤN DATABASE THỰC TẾ ---

/**
 * Lấy thông tin người dùng (Lấy businessType)
 */
export async function getUserProfile(userId: string): Promise<{ businessType: string } | null> {
    try {
        const connection = getConnection();
        // Giả định bảng User có trường 'businessType'
        const user: any = await connection.getRepository('User').findOne({ where: { id: userId } });
        if (!user) return null;
        return { businessType: user.businessType }; 
    } catch (error) {
        console.error("Lỗi truy vấn User Profile:", error);
        return null;
    }
}

/**
 * Hàm tính tổng doanh thu trong một khoảng thời gian (Aggregation)
 */
export async function calculateTotalRevenue(userId: string, startDate: Date, endDate: Date): Promise<number> {
    try {
        const connection = getConnection();
        // Tối ưu hóa: Đảm bảo bảng Transactions có INDEX trên các cột user_id và date
        const result = await connection
            .getRepository('Transaction')
            .createQueryBuilder('transaction')
            .select('SUM(transaction.amount)', 'total')
            .where('transaction.user_id = :userId', { userId })
            .andWhere('transaction.date >= :startDate', { startDate: startDate.toISOString() })
            .andWhere('transaction.date <= :endDate', { endDate: endDate.toISOString() })
            .getRawOne();
            
        const total = parseFloat(result?.total);
        return isNaN(total) ? 0 : total;
    } catch (error) {
        console.error("Lỗi truy vấn Total Revenue:", error);
        return 0;
    }
}

/**
 * [BỔ SUNG] Lấy dữ liệu bán hàng chi tiết (cho Báo cáo Bán hàng)
 */
export async function getDetailedSalesData(userId: string): Promise<any[]> {
    try {
        const connection = getConnection();
        // Lấy 100 giao dịch gần nhất
        const sales = await connection.getRepository('Transaction').find({ 
            where: { user_id: userId },
            order: { date: 'DESC' },
            take: 100 
        });
        return sales;
    } catch (error) {
        console.error("Lỗi truy vấn Detailed Sales Data:", error);
        return [];
    }
}

/**
 * [BỔ SUNG] Tính toán Doanh thu thuần (Net Revenue)
 * Doanh thu thuần = Tổng Doanh thu - Tổng Chi phí
 */
export async function getNetRevenue(userId: string): Promise<number> {
    try {
        const connection = getConnection();
        const now = new Date();
        const startOfYear = new Date(now.getFullYear(), 0, 1);

        // 1. Tính Tổng Doanh thu (Gross Revenue)
        const grossRevenue = await calculateTotalRevenue(userId, startOfYear, now);

        // 2. Tính Tổng Chi phí (Giả định có bảng "Expense")
        const expenseResult = await connection
            .getRepository('Expense') // Thay bằng tên bảng chi phí thực tế
            .createQueryBuilder('expense')
            .select('SUM(expense.amount)', 'total')
            .where('expense.user_id = :userId', { userId })
            .andWhere('expense.date >= :startDate', { startDate: startOfYear.toISOString() })
            .andWhere('expense.date <= :endDate', { endDate: now.toISOString() })
            .getRawOne();
            
        const totalExpenses = parseFloat(expenseResult?.total) || 0;

        return grossRevenue - totalExpenses;

    } catch (error) {
        console.error("Lỗi truy vấn Net Revenue:", error);
        return 0;
    }
}