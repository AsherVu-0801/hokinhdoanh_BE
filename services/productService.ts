import { pool } from "../db";
import { Product } from "../models/Product";

export async function getProducts() {
  const result = await pool.query("SELECT * FROM products ORDER BY id");
  return result.rows;
}

export async function addProduct(data: Partial<Product>) {
  const result = await pool.query(
    "INSERT INTO products (name, vatrate, ptncnrate) VALUES ($1,$2,$3) RETURNING *",
    [data.name, data.vatRate ?? 0.03, data.ptncnRate ?? 0.005]
  );
  return result.rows[0];
}

export async function updateProduct(id: number, data: Partial<Product>) {
  const result = await pool.query(
    "UPDATE products SET name = $1 WHERE id = $2 RETURNING *",
    [data.name, id]
  );
  return result.rows[0];
}

export async function deleteProduct(id: number) {
  const result = await pool.query(
    "DELETE FROM products WHERE id = $1 RETURNING *",
    [id]
  );
  return result.rows[0];
}
export async function getProduct(id: number) {
  const result = await pool.query(
    "SELECT * FROM products WHERE id = $1",
    [id]
  );
  return result.rows[0];
}

// 📌 Lấy dữ liệu Dashboard tổng quan
export async function getDashboardData() {
  // tổng doanh thu EXPORT
  const revenue = await pool.query(
    `SELECT COALESCE(SUM(totalsell), 0) AS total_revenue
     FROM transactions
     WHERE type = 'EXPORT'`
  );

  // tổng số lượng hàng đã bán
  const sold = await pool.query(
    `SELECT COALESCE(SUM(quantity), 0) AS total_sold
     FROM transactions
     WHERE type = 'EXPORT'`
  );

  // tổng giá trị tồn kho
  const stock = await pool.query(
    `SELECT 
        COALESCE(SUM(
            (COALESCE(im.total_import, 0) - COALESCE(ex.total_export, 0)) * COALESCE(p.costprice, 0)
        ), 0) AS stock_value
     FROM products p
     LEFT JOIN (
        SELECT productid, SUM(quantity) AS total_import
        FROM transactions
        WHERE type = 'IMPORT'
        GROUP BY productid
     ) im ON p.id = im.productid
     LEFT JOIN (
        SELECT productid, SUM(quantity) AS total_export
        FROM transactions
        WHERE type = 'EXPORT'
        GROUP BY productid
     ) ex ON p.id = ex.productid`
  );

  return {
    total_revenue: revenue.rows[0].total_revenue,
    total_sold: sold.rows[0].total_sold,
    stock_value: stock.rows[0].stock_value
  };
}
