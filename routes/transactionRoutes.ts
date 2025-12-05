import express from "express";
import * as transactionService from "../services/transactionService";
import { importProduct, exportProduct, getInventory } from "../controllers/transactionController";

const router = express.Router();

// --------------------
// Lấy toàn bộ giao dịch
// --------------------
router.get("/", async (req, res) => {
  const data = await transactionService.getTransactions();
  res.json(data);
});

// --------------------
// Thêm giao dịch thủ công
// --------------------
router.post("/", async (req, res) => {
  const data = await transactionService.addTransaction(req.body);
  res.json(data);
});

// --------------------
// Lọc giao dịch theo ngày
// --------------------
router.get("/filter", async (req, res) => {
  const { from, to } = req.query;
  const data = await transactionService.filterTransactions(
    String(from),
    String(to)
  );
  res.json(data);
});

// --------------------
// Tồn kho chi tiết
// --------------------
router.get("/inventory", getInventory);

// --------------------
// Nhập hàng
// --------------------
router.post("/import", importProduct);

// --------------------
// Xuất hàng
// --------------------
router.post("/export", exportProduct);

export default router;
