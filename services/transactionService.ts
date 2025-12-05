import { pool } from "../db";

export async function getTransactions() {
  const result = await pool.query("SELECT * FROM transactions ORDER BY id");
  return result.rows;
}

export async function addTransaction(data: any) {
  const result = await pool.query(
    `INSERT INTO transactions (productId, date, type, quantity, amount)
     VALUES ($1, $2, $3, $4, $5)
     RETURNING *`,
    [data.productId, data.date, data.type, data.quantity, data.amount]
  );
  return result.rows[0];
}

export async function filterTransactions(from: string, to: string) {
  const result = await pool.query(
    `
      SELECT *
      FROM transactions
      WHERE date >= $1
        AND date <= $2
      ORDER BY date ASC
    `,
    [from, to]
  );

  return result.rows;
}

export async function getInventory() {
  const result = await pool.query(
    `
      SELECT 
        p.id AS productId,
        p.name,
        COALESCE(SUM(CASE WHEN t.type = 'IMPORT' THEN t.quantity ELSE 0 END), 0) AS total_import,
        COALESCE(SUM(CASE WHEN t.type = 'EXPORT' THEN t.quantity ELSE 0 END), 0) AS total_export,
        COALESCE(SUM(CASE WHEN t.type = 'IMPORT' THEN t.quantity ELSE 0 END), 0)
        -
        COALESCE(SUM(CASE WHEN t.type = 'EXPORT' THEN t.quantity ELSE 0 END), 0)
        AS stock
      FROM products p
      LEFT JOIN transactions t ON p.id = t.productId
      GROUP BY p.id, p.name
      ORDER BY p.id;
    `
  );

  return result.rows;
}


export async function importProduct(data: any) {
  const { productId, date, quantity, costPrice } = data;

  const totalAmount = quantity * costPrice;
  const vat = 0;    
  const tncn = 0;

  const result = await pool.query(
    `INSERT INTO transactions 
      (productId, date, type, quantity, costPrice, totalAmount, vat, tncn)
     VALUES ($1, $2, 'IMPORT', $3, $4, $5, $6, $7)
     RETURNING *`,
    [productId, date, quantity, costPrice, totalAmount, vat, tncn]
  );

  return result.rows[0];
}
export async function exportProduct(data: any) {
  const { productId, date, quantity, priceSell } = data;

  const totalAmount = quantity * priceSell;

  // Thuế 2026 hàng hóa:
  const vat = totalAmount * 0.01;   // 1%
  const tncn = totalAmount * 0.005; // 0.5%

  const result = await pool.query(
    `INSERT INTO transactions
      (productId, date, type, quantity, priceSell, totalAmount, vat, tncn)
     VALUES ($1, $2, 'EXPORT', $3, $4, $5, $6, $7)
     RETURNING *`,
    [productId, date, quantity, priceSell, totalAmount, vat, tncn]
  );

  return result.rows[0];
}
