import { pool } from "../db";

// =======================
// BÁO CÁO DOANH THU
// =======================
export async function getRevenue(from: string, to: string) {
  const result = await pool.query(
    `
      SELECT
        COALESCE(SUM(CASE WHEN type='IMPORT' THEN totalAmount END),0) AS import_total,
        COALESCE(SUM(CASE WHEN type='EXPORT' THEN totalAmount END),0) AS export_total,
        COALESCE(SUM(vat),0) AS vat_total,
        COALESCE(SUM(tncn),0) AS tncn_total
      FROM transactions
      WHERE date BETWEEN $1 AND $2
    `,
    [from, to]
  );

  const row = result.rows[0];
  const gross_profit = row.export_total - row.import_total;
  const net_profit = gross_profit - row.vat_total - row.tncn_total;

  return {
    import_total: row.import_total,
    export_total: row.export_total,
    vat_total: row.vat_total,
    tncn_total: row.tncn_total,
    gross_profit,
    net_profit,
  };
}

// =======================
// BÁO CÁO THUẾ THEO THÁNG
// =======================
export async function getMonthlyTax(month: number, year: number) {
  const result = await pool.query(
    `
      SELECT 
        COALESCE(SUM(vat),0) AS vat_total,
        COALESCE(SUM(tncn),0) AS tncn_total
      FROM transactions
      WHERE EXTRACT(MONTH FROM date) = $1
        AND EXTRACT(YEAR FROM date) = $2
    `,
    [month, year]
  );

  return result.rows[0];
}

// =======================
// BÁO CÁO BÁN HÀNG CƠ BẢN
// =======================
export async function getSalesReport(from: string, to: string) {
  const result = await pool.query(
    `
      SELECT
        COALESCE(SUM(quantity),0) AS total_quantity,
        COALESCE(SUM(totalAmount),0) AS total_revenue,
        COALESCE(SUM(vat),0) AS vat_total,
        COALESCE(SUM(tncn),0) AS tncn_total
      FROM transactions
      WHERE type='EXPORT'
        AND date BETWEEN $1 AND $2
    `,
    [from, to]
  );

  const row = result.rows[0];
  const net_profit = row.total_revenue - row.vat_total - row.tncn_total;

  return {
    total_quantity: row.total_quantity,
    total_revenue: row.total_revenue,
    vat_total: row.vat_total,
    tncn_total: row.tncn_total,
    net_profit,
  };
}

// =======================
// DASHBOARD TỔNG QUAN
// =======================
export async function getDashboardData() {
  const today = new Date().toISOString().split("T")[0];

  const todaySale = await pool.query(
    `
      SELECT
        COALESCE(SUM(totalAmount),0) AS revenue,
        COALESCE(SUM(totalAmount - vat - tncn),0) AS profit,
        COALESCE(SUM(quantity),0) AS quantity
      FROM transactions
      WHERE type='EXPORT'
        AND date = $1
    `,
    [today]
  );

  const inventory = await pool.query(
    `
      SELECT 
        SUM(
          CASE WHEN type='IMPORT' THEN quantity*costPrice
               WHEN type='EXPORT' THEN -quantity*costPrice
          END
        ) AS inventory_value
      FROM transactions
    `
  );

  return {
    today_revenue: todaySale.rows[0].revenue,
    today_profit: todaySale.rows[0].profit,
    today_quantity: todaySale.rows[0].quantity,
    inventory_value: inventory.rows[0].inventory_value,
  };
}
// DASHBOARD tổng hợp theo tháng
export async function getDashboard(month: number, year: number) {
  const result = await pool.query(
    `
    SELECT
      p.id AS productid,
      p.name,
      SUM(CASE WHEN t.type = 'IMPORT' THEN t.quantity ELSE 0 END) AS total_import,
      SUM(CASE WHEN t.type = 'EXPORT' THEN t.quantity ELSE 0 END) AS total_export,

      -- Tồn kho
      SUM(
        CASE 
          WHEN t.type = 'IMPORT' THEN t.quantity
          WHEN t.type = 'EXPORT' THEN -t.quantity
          ELSE 0 
        END
      ) AS stock,

      -- Tổng giá trị bán
      SUM(CASE WHEN t.type = 'EXPORT' THEN t.totalAmount ELSE 0 END) AS total_revenue,

      -- Tổng giá vốn nhập
      SUM(CASE WHEN t.type = 'IMPORT' THEN t.quantity * t.costPrice ELSE 0 END) AS total_import_cost,

      -- Thuế VAT + TNCN
      SUM(CASE WHEN t.type = 'EXPORT' THEN t.vat ELSE 0 END) AS vat_total,
      SUM(CASE WHEN t.type = 'EXPORT' THEN t.tncn ELSE 0 END) AS tncn_total

    FROM products p
    LEFT JOIN transactions t
      ON p.id = t.productId 
      AND EXTRACT(MONTH FROM t.date) = $1
      AND EXTRACT(YEAR FROM t.date) = $2

    GROUP BY p.id, p.name
    ORDER BY p.id;
    `,
    [month, year]
  );

  // Tính thêm lợi nhuận & tỉ lệ lợi nhuận
  const data = result.rows.map((item: any) => {
    const revenue = Number(item.total_revenue || 0);
    const importCost = Number(item.total_import_cost || 0);
    const grossProfit = revenue - importCost;

    return {
      ...item,
      gross_profit: grossProfit,
      profit_rate: importCost === 0 ? 0 : Number((grossProfit / importCost * 100).toFixed(2))
    };
  });

  return data;
}

